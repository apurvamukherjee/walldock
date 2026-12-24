import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { buildCatalogue, slugify } from "./catalogue.mjs";

let dir, options;
const picture = (width, height, colour = "#102040") =>
  sharp({ create: { width, height, channels: 3, background: colour } })
    .png()
    .toBuffer();

async function put(library, slug, files) {
  await mkdir(path.join(options.source, library, slug), { recursive: true });
  for (const [name, content] of Object.entries(files)) await writeFile(path.join(options.source, library, slug, name), content);
}

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "walldock-"));
  options = { source: path.join(dir, "wallpapers"), publicDir: path.join(dir, "public"), cacheDir: path.join(dir, "cache") };
  await put("anime", "night-bus", {
    "macbook.png": await picture(3840, 2486),
    "mobile.png": await picture(1170, 2532),
    "about.json": '{"title":"Night Bus","dock":1,"artist":"A. Painter"}',
  });
  await put("abstract", "plain-white", { "macbook.png": await picture(3840, 2486, "#ffffff") });
  await writeFile(path.join(options.source, "abstract/library.json"), '{"order":1}');
});
after(() => rm(dir, { recursive: true, force: true }));

test("a wallpaper offers two MacBook sizes and one mobile file", async () => {
  const { wallpapers } = await buildCatalogue(options);
  const bus = wallpapers.find((wallpaper) => wallpaper.slug === "night-bus");
  assert.deepEqual(
    [...bus.macbook.downloads, ...bus.mobile.downloads].map(({ id, width, height }) => [id, width, height]),
    [
      ["macbook-small", 3024, 1986],
      ["macbook-big", 3840, 2486],
      ["mobile", 1170, 2532],
    ],
  );
  assert.equal(bus.artist, "A. Painter");
});

test("text over the picture suits the part it stands on, not the whole", async () => {
  const floor = await sharp({ create: { width: 3840, height: 700, channels: 3, background: "#fff" } }).png().toBuffer();
  const dark = sharp({ create: { width: 3840, height: 2486, channels: 3, background: "#000" } });
  await put("abstract", "floor", { "macbook.png": await dark.composite([{ input: floor, left: 0, top: 1786 }]).png().toBuffer() });
  const { wallpapers } = await buildCatalogue(options);
  await rm(path.join(options.source, "abstract/floor"), { recursive: true });
  const { top, bottom, corner } = wallpapers.find((wallpaper) => wallpaper.slug === "floor").macbook;
  assert.deepEqual([top, bottom, corner], ["dark", "light", "light"]);
});

test("lettering on a plain background is framed whole in the dock", async () => {
  const wide = sharp({ create: { width: 3840, height: 2486, channels: 3, background: "#000" } });
  const bar = await sharp({ create: { width: 3200, height: 300, channels: 3, background: "#fff" } }).png().toBuffer();
  await put("abstract", "bar", { "macbook.png": await wide.composite([{ input: bar, left: 320, top: 1093 }]).png().toBuffer() });
  const { wallpapers } = await buildCatalogue(options);
  await rm(path.join(options.source, "abstract/bar"), { recursive: true });
  const tile = path.join(options.publicDir, wallpapers.find((wallpaper) => wallpaper.slug === "bar").tile);
  const { data } = await sharp(tile).extract({ left: 0, top: 120, width: 240, height: 1 }).greyscale().raw().toBuffer({ resolveWithObject: true });
  assert.ok(data[4] < 40 && data[235] < 40, "there is room at both ends");
  assert.ok(data[30] > 215 && data[210] > 215, "neither end is cut off");
});

test("the full-size download is the original, byte for byte", async () => {
  const { wallpapers } = await buildCatalogue(options);
  const big = wallpapers.find((wallpaper) => wallpaper.slug === "night-bus").macbook.downloads[1];
  assert.deepEqual(await readFile(path.join(options.publicDir, big.href)), await readFile(path.join(options.source, "anime/night-bus/macbook.png")));
});

test("names fall back to the folder, and a missing mobile version is allowed", async () => {
  const { wallpapers, libraries } = await buildCatalogue(options);
  const white = wallpapers.find((wallpaper) => wallpaper.slug === "plain-white");
  assert.equal(white.title, "Plain White");
  assert.equal(white.mobile, null);
  assert.equal(white.macbook.top, "light");
  assert.deepEqual(
    libraries.map((library) => library.slug),
    ["abstract", "anime"],
  );
});

test("a picture too small for the sharpest MacBook is refused with its size", async () => {
  await put("anime", "tiny", { "macbook.png": await picture(1920, 1080) });
  await assert.rejects(buildCatalogue(options), /1920 × 1080.*3472 × 2266/);
  await rm(path.join(options.source, "anime/tiny"), { recursive: true });
});

test("titles become plain web addresses", () => {
  assert.equal(slugify("Someone’s Home, Crème & Co."), "someones-home-creme-co");
});
