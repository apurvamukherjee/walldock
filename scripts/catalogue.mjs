import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screens = JSON.parse(await readFile(path.join(root, "screens.json"), "utf8"));

/** Preview widths per device. The last one also gets a JPEG for browsers without AVIF. */
const PREVIEWS = { macbook: [640, 1280, 1920, 2880], mobile: [400, 800, 1170] };
/** Raise this when the way previews are made changes, so cached ones are rebuilt. */
const RECIPE = "3";
const PICTURE = /\.(png|jpe?g)$/i;

export const slugify = (text) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const titleCase = (slug) =>
  slug
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");

/** The original has to be at least as large as the sharpest screen it is offered for. */
export async function measure(file, device) {
  const { width, height } = await sharp(file).metadata();
  const floor = screens[device === "macbook" ? "macbook-big" : "mobile"];
  if (width < floor.width || height < floor.height)
    throw new Error(`${file} is ${width} × ${height}. A ${device} original needs at least ${floor.width} × ${floor.height}.`);
  if (device === "macbook" ? width <= height : width >= height)
    throw new Error(`${file} is ${width} × ${height}, which is the wrong way round for ${device}.`);
  return { width, height };
}

async function readJson(file) {
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${error.message}`);
  }
}

const folders = async (dir) =>
  (await readdir(dir, { withFileTypes: true })).filter((entry) => entry.isDirectory() && !entry.name.startsWith(".")).map((entry) => entry.name);

/** Whether light or dark text reads better over a horizontal band of the picture, or over the left part of it. */
async function tone(file, { width, height }, from, to, across = 1) {
  const top = Math.round(height * from);
  const band = await sharp(file)
    .extract({ left: 0, top, width: Math.round(width * across), height: Math.round(height * to) - top })
    .resize(32, 8, { fit: "fill" })
    .removeAlpha()
    .png()
    .toBuffer(); // stats() looks at the whole input, so the band has to be cut out first
  const { channels } = await sharp(band).stats();
  const [r, g, b] = channels.map((channel) => channel.mean);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? "light" : "dark";
}

/** The picture's most colourful tone, lifted until it is visible on a dark or a light surface. */
async function accentOf(file) {
  const { data } = await sharp(file).resize(48, 48, { fit: "cover" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bins = new Map();
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b),
      chroma = max - min;
    if (chroma < 18) continue;
    const hue = 60 * (max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4);
    const bin = Math.floor(hue / 24);
    const entry = bins.get(bin) ?? { weight: 0, x: 0, y: 0 };
    entry.weight += chroma * chroma;
    entry.x += Math.cos((hue * Math.PI) / 180) * chroma * chroma;
    entry.y += Math.sin((hue * Math.PI) / 180) * chroma * chroma;
    bins.set(bin, entry);
  }
  const best = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
  if (!best) return "hsl(0 0% 62%)";
  return `hsl(${Math.round((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360} 72% 58%)`;
}

/**
 * A square of the picture for the dock. Lettering or a figure on a plain
 * background is framed whole; anything else is cut where the detail is.
 */
async function tileOf(file, size) {
  const small = await sharp(file).resize(960).removeAlpha().png().toBuffer({ resolveWithObject: true });
  const { width, height } = small.info;
  const { data: corner } = await sharp(small.data).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const background = { r: corner[0], g: corner[1], b: corner[2] };
  const { info } = await sharp(small.data).trim({ background, threshold: 24 }).toBuffer({ resolveWithObject: true });
  const [left, top] = [-info.trimOffsetLeft, -info.trimOffsetTop];
  const plain = left > width * 0.05 && top > height * 0.05 && left + info.width < width * 0.98;
  if (!plain) return sharp(file).resize(size, size, { fit: "cover", position: "attention" });

  const side = Math.round(Math.max(info.width, info.height) * 1.16);
  const above = top + info.height > height * 0.98 ? side - info.height : Math.round((side - info.height) / 2); // cut off by the edge: leave it standing there
  const beside = Math.round((side - info.width) / 2);
  const box = await sharp(small.data).extract({ left, top, width: info.width, height: info.height }).toBuffer();
  const framed = await sharp({ create: { width: side, height: side, channels: 3, background } }).composite([{ input: box, left: beside, top: above }]).png().toBuffer();
  return sharp(framed).resize(size, size);
}

/**
 * Turn a folder of originals into everything the site needs.
 *
 * source/<library>/<wallpaper>/macbook.png, mobile.png, about.json
 *
 * Writes downloads to publicDir/files and previews to publicDir/previews, and
 * returns the catalogue. Finished work is kept in cacheDir under the original's
 * content hash, so a second run only touches what changed.
 */
export async function buildCatalogue({ source, publicDir, cacheDir }) {
  await Promise.all(["files", "previews"].map((dir) => rm(path.join(publicDir, dir), { recursive: true, force: true })));

  /** Make a file once, keep it in the cache, and place it in the public folder. */
  async function produce(key, publicPath, make) {
    const cached = path.join(cacheDir, `${RECIPE}-${key}`);
    if (!existsSync(cached)) {
      await mkdir(cacheDir, { recursive: true });
      await writeFile(cached, await make());
    }
    const target = path.join(publicDir, publicPath);
    await mkdir(path.dirname(target), { recursive: true });
    await cp(cached, target);
    return `/${publicPath}`;
  }

  async function readDevice(slug, device, file) {
    const size = await measure(file, device);
    const bytes = await readFile(file);
    let decoded;
    /** The picture as raw pixels, unpacked at most once however many sizes are cut from it. */
    const pixels = async () => {
      decoded ??= sharp(bytes).toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const { data, info } = await decoded;
      return sharp(data, { raw: info });
    };
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
    const extension = path.extname(file).toLowerCase();
    const ids = Object.keys(screens).filter((id) => id.startsWith(device));

    const downloads = [];
    for (const id of ids) {
      const name = `walldock-${slug}-${id === "macbook-small" ? "macbook-13-14" : id === "macbook-big" ? "macbook-15-16" : "mobile"}${extension}`;
      const publicPath = `files/${hash}/${name}`;
      const target = path.join(publicDir, publicPath);
      let { width, height } = size;
      if (id === "macbook-small") {
        ({ width, height } = screens[id]);
        await produce(`${hash}-${id}${extension}`, publicPath, () => {
          const cut = sharp(bytes).resize(width, height, { fit: "cover", kernel: "lanczos3" }).keepIccProfile();
          return (extension === ".png" ? cut.png({ compressionLevel: 9 }) : cut.jpeg({ quality: 97, chromaSubsampling: "4:4:4" })).toBuffer();
        });
      } else {
        await mkdir(path.dirname(target), { recursive: true });
        await cp(file, target);
      }
      downloads.push({ id, href: `/${publicPath}`, name, width, height, bytes: (await stat(target)).size });
    }

    const widths = PREVIEWS[device].filter((width) => width <= size.width);
    const avif = await Promise.all(
      widths.map(async (width) => ({
        width,
        src: await produce(`${hash}-${width}.avif`, `previews/${slug}-${device}-${width}.${hash}.avif`, async () =>
          (await pixels()).resize(width).avif({ quality: 64, effort: 3 }).toBuffer(),
        ),
      })),
    );
    const fallbackWidth = widths.at(device === "macbook" ? -2 : -1);
    const jpeg = await produce(`${hash}-${fallbackWidth}.jpg`, `previews/${slug}-${device}-${fallbackWidth}.${hash}.jpg`, async () =>
      (await pixels()).resize(fallbackWidth).jpeg({ quality: 84, mozjpeg: true }).toBuffer(),
    );
    const blur = await sharp(bytes).resize(24).blur(1).webp({ quality: 40 }).toBuffer();

    return {
      view: {
        ...size,
        avif,
        jpeg,
        blur: `data:image/webp;base64,${blur.toString("base64")}`,
        top: await tone(bytes, size, 0, 0.05),
        bottom: await tone(bytes, size, 0.8, 1),
        corner: await tone(bytes, size, 0.86, 0.97, 0.12),
        downloads,
      },
      bytes,
      hash,
    };
  }

  const libraries = [];
  const wallpapers = [];
  for (const library of await folders(source)) {
    const about = await readJson(path.join(source, library, "library.json"));
    libraries.push({ slug: library, title: about.title ?? titleCase(library), order: about.order ?? 99 });

    for (const slug of await folders(path.join(source, library))) {
      const dir = path.join(source, library, slug);
      if (slug !== slugify(slug)) throw new Error(`Rename ${dir} to "${slugify(slug)}": folder names become web addresses.`);
      if (wallpapers.some((other) => other.slug === slug)) throw new Error(`Two wallpapers are called "${slug}". Rename one of the folders.`);

      const files = await readdir(dir);
      const find = (device) => files.find((file) => PICTURE.test(file) && path.parse(file).name.toLowerCase() === device);
      const devices = {};
      for (const device of ["macbook", "mobile"]) {
        const file = find(device);
        if (file) devices[device] = await readDevice(slug, device, path.join(dir, file));
      }
      const main = devices.macbook ?? devices.mobile;
      if (!main) throw new Error(`${dir} has no macbook.png or mobile.png.`);

      const details = await readJson(path.join(dir, "about.json"));
      wallpapers.push({
        slug,
        library,
        title: details.title ?? titleCase(slug),
        dock: details.dock ?? null,
        added: details.added ?? null,
        artist: details.artist ?? null,
        source: details.source ?? null,
        accent: await accentOf(main.bytes),
        tile: await produce(`${main.hash}-tile.jpg`, `previews/${slug}-tile.${main.hash}.jpg`, async () =>
          (await tileOf(main.bytes, 240)).jpeg({ quality: 88, mozjpeg: true }).toBuffer(),
        ),
        card: await produce(`${main.hash}-card.jpg`, `previews/${slug}-card.${main.hash}.jpg`, () =>
          sharp(main.bytes).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 86, mozjpeg: true }).toBuffer(),
        ),
        macbook: devices.macbook?.view ?? null,
        mobile: devices.mobile?.view ?? null,
      });
    }
  }

  const newestFirst = (a, b) => (b.added ?? "").localeCompare(a.added ?? "") || (a.dock ?? 99) - (b.dock ?? 99) || a.title.localeCompare(b.title);
  return {
    libraries: libraries
      .filter((library) => wallpapers.some((wallpaper) => wallpaper.library === library.slug))
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
      .map(({ slug, title }) => ({ slug, title })),
    wallpapers: wallpapers.sort(newestFirst),
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now();
  try {
    const catalogue = await buildCatalogue({
      source: path.join(root, "wallpapers"),
      publicDir: path.join(root, "public"),
      cacheDir: path.join(root, ".next/cache/walldock"),
    });
    await writeFile(path.join(root, "src/lib/catalogue.json"), JSON.stringify(catalogue, null, 1));
    console.log(
      `${catalogue.wallpapers.length} wallpapers in ${catalogue.libraries.length} libraries, ready in ${((Date.now() - started) / 1000).toFixed(1)} s`,
    );
  } catch (error) {
    console.error(`\n  ${error.message}\n`);
    process.exit(1);
  }
}
