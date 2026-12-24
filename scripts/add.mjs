import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { measure, slugify } from "./catalogue.mjs";

const HOW = `
  npm run add -- --library anime --title "Last Train Home" --macbook ~/mac.png --mobile ~/phone.png

  --library   the library it goes in; a new name makes a new library
  --title     the name shown on the site
  --macbook   the MacBook original, at least 3472 × 2266 (both MacBook sizes come from it)
  --mobile    the mobile original, at least 1170 × 2532
  --artist    who made it, if it isn't yours
  --source    where it comes from, as a web address
  --dock      its place in the dock on the front page, such as 3
`;

const { values } = parseArgs({
  options: Object.fromEntries(["library", "title", "macbook", "mobile", "artist", "source", "dock"].map((name) => [name, { type: "string" }])),
});

try {
  if (!values.library || !values.title || !(values.macbook || values.mobile))
    throw new Error(`A library, a title and at least one picture are needed.\n${HOW}`);
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../wallpapers", slugify(values.library), slugify(values.title));
  if (existsSync(dir))
    throw new Error(`"${values.title}" is already in ${values.library}. Change its files in ${path.relative(process.cwd(), dir)} instead.`);

  const pictures = ["macbook", "mobile"].filter((device) => values[device]);
  for (const device of pictures) await measure(values[device], device);

  await mkdir(dir, { recursive: true });
  for (const device of pictures) await copyFile(values[device], path.join(dir, device + path.extname(values[device]).toLowerCase()));
  const about = {
    title: values.title,
    added: new Date().toLocaleDateString("en-CA"),
    ...(values.dock && { dock: Number(values.dock) }),
    ...(values.artist && { artist: values.artist }),
    ...(values.source && { source: values.source }),
  };
  await writeFile(path.join(dir, "about.json"), JSON.stringify(about, null, 2) + "\n");
  console.log(`Added ${path.relative(process.cwd(), dir)}. Commit and push it, and the site updates itself.`);
} catch (error) {
  console.error(`\n  ${error.message}\n`);
  process.exit(1);
}
