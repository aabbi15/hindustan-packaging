#!/usr/bin/env node
/**
 * Turns the landing-page photo originals into the 4:3 JPEGs the site serves.
 *
 *   node scripts/prepare-home-photos.mjs <source-dir>
 *
 * Reads every `sage-cat-*.png` / `sage-home-*.png` in <source-dir> and writes `cat-*-sage.jpg` /
 * `home-*-sage.jpg` to public/images/home/ (cover-cropped to 1200x900). The names are the keys in
 * src/components/home/HomePhoto.tsx.
 *
 * The photos are shot on a muted sage backdrop so kraft and white packaging stands apart from the bone page
 * and the white cards. The suffix doubles as a cache-buster: change it when you replace the photos, because
 * Next.js keeps optimised copies of images by URL.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SUFFIX = "sage";
const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/prepare-home-photos.mjs <source-dir>");
  process.exit(1);
}
const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "images", "home");
fs.mkdirSync(outDir, { recursive: true });

const re = new RegExp(`^${SUFFIX}-(cat|home)-.*\\.png$`);
for (const f of fs.readdirSync(src).filter((f) => re.test(f)).sort()) {
  const dest = path.join(outDir, f.replace(`${SUFFIX}-`, "").replace(/\.png$/, `-${SUFFIX}.jpg`));
  await sharp(path.join(src, f)).resize(1200, 900, { fit: "cover" }).jpeg({ quality: 84, mozjpeg: true }).toFile(dest);
  console.log(path.relative(process.cwd(), dest));
}
