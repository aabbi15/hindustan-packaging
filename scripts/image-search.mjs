// Find images by keyword in the reference library and in our own folders.
// Usage: node scripts/image-search.mjs <word> [more words] [--limit=40] [--own]
// All words must match (folder names, product title, SKU, sizes).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const limit = Number(args.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 40);
const ownOnly = args.includes("--own");
const words = args.filter((a) => !a.startsWith("--")).map((w) => w.toLowerCase());

if (!words.length) {
  console.error("Usage: node scripts/image-search.mjs <word> [more words] [--limit=40] [--own]");
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const hits = [];

const own = join(root, "public/images");
if (existsSync(own)) {
  for (const f of walk(own)) {
    if (!/\.(png|jpe?g|webp|avif|svg)$/i.test(f)) continue;
    const rel = f.replace(`${root}/`, "");
    if (words.every((w) => rel.toLowerCase().includes(w))) hits.push({ rel, note: "own" });
  }
}

const indexPath = join(root, "assets/reference/schmancy/index.json");
if (!ownOnly && existsSync(indexPath)) {
  const { images } = JSON.parse(readFileSync(indexPath, "utf8"));
  for (const i of images) {
    const hay = `${i.file} ${i.title} ${i.sku ?? ""} ${(i.options ?? []).join(" ")}`.toLowerCase();
    if (words.every((w) => hay.includes(w))) hits.push({ rel: i.file, note: `reference: ${i.title}${i.sku ? ` (${i.sku})` : ""}` });
  }
}

for (const h of hits.slice(0, limit)) console.log(`${h.rel}\n    ${h.note}`);
console.log(`\n${hits.length} match${hits.length === 1 ? "" : "es"}${hits.length > limit ? `, showing ${limit} (use --limit=N)` : ""}`);
