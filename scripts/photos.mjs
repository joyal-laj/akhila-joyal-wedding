// Optimises your photos for the web.
//   1. Put original photos in  assets/photos/   (JPG / PNG / WEBP)
//   2. Run:  npm run photos
// Writes small WebP files to public/photos/ and a list to src/photos.json.
//
// Special name: hero (the big photo at the top).
// gallery-01, gallery-02 … keep their number. Any other file name is
// added to the gallery automatically (in alphabetical order).

import sharp from "sharp";
import { readdir, mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const SRC = "assets/photos";
const OUT = "public/photos";
const MANIFEST = "src/photos.json";
const SPECIAL = ["hero"];

if (!existsSync(SRC)) {
  console.error(`No ${SRC}/ folder found. Create it and add your photos.`);
  process.exit(1);
}

const files = (await readdir(SRC))
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const named = new Map(); // outName -> file
const extras = [];
for (const f of files) {
  const stem = path.parse(f).name.toLowerCase().trim();
  if (SPECIAL.includes(stem)) named.set(stem, f);
  else if (/^gallery-\d+$/.test(stem)) {
    const n = parseInt(stem.split("-")[1], 10);
    named.set(`gallery-${String(n).padStart(2, "0")}`, f);
  } else extras.push(f);
}
let next = 1;
for (const f of extras) {
  while (named.has(`gallery-${String(next).padStart(2, "0")}`)) next++;
  const name = `gallery-${String(next).padStart(2, "0")}`;
  named.set(name, f);
  console.log(`  ${f}  →  ${name}`);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const manifest = { photos: {}, gallery: [] };
for (const [name, file] of [...named.entries()].sort()) {
  const input = sharp(path.join(SRC, file)).rotate(); // respect phone orientation
  const big = name === "hero" ? 2000 : 1600;
  const full = await input
    .clone()
    .resize({ width: big, height: big, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(path.join(OUT, `${name}.webp`));
  await input
    .clone()
    .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 72 })
    .toFile(path.join(OUT, `${name}-thumb.webp`));
  if (name === "hero") {
    // Phone-sized hero (loads much faster on mobile data)
    await input
      .clone()
      .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 74 })
      .toFile(path.join(OUT, "hero-md.webp"));
  }
  manifest.photos[name] = { w: full.width, h: full.height };
  if (name.startsWith("gallery-")) manifest.gallery.push(name);
  console.log(`✓ ${name}.webp  (${full.width}×${full.height}, ${Math.round(full.size / 1024)} KB)`);
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
const missing = SPECIAL.filter((s) => !manifest.photos[s]);
console.log(`\nDone: ${Object.keys(manifest.photos).length} photos, ${manifest.gallery.length} in the gallery.`);
if (missing.length) console.log(`Still missing: ${missing.join(", ")} (placeholders will show).`);
