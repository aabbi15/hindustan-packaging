// Builds the image directories.
//
//   public/images/            Our own, published images. One folder per use, and one per catalogue
//                             category and subcategory (created from src/generated/catalogue.json).
//   assets/reference/schmancy Reference photos from the scraped schmancy.in catalogue, sorted into
//                             the same category folders. NOT published: outside public/ and git-ignored.
//
// Usage: node scripts/build-image-library.mjs [path/to/schmancy_scraper_package/output]
// Safe to re-run. Files are copied with copy-on-write where the disk supports it (APFS), so the
// reference library costs almost no extra disk space.

import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = resolve(process.argv[2] ?? "/Users/abbi/Desktop/screenshots/schmancy_scraper_package/output");
const publicImages = join(root, "public/images");
const refRoot = join(root, "assets/reference/schmancy");

const catalogue = JSON.parse(readFileSync(join(root, "src/generated/catalogue.json"), "utf8"));

function keep(dir) {
  mkdirSync(dir, { recursive: true });
  const f = join(dir, ".gitkeep");
  if (!existsSync(f)) writeFileSync(f, "");
}

// 1. Own image tree (published) ----------------------------------------------------------------
const usage = ["hero", "brand", "industries", "process", "about", "social"];
usage.forEach((u) => keep(join(publicImages, u)));

const topLevel = catalogue.categories.filter((c) => !c.parent_category_id && c.is_active).sort((a, b) => a.display_order - b.display_order);
for (const cat of topLevel) {
  const subs = catalogue.categories.filter((c) => c.parent_category_id === cat.category_id && c.is_active);
  keep(join(publicImages, "products", cat.slug));
  subs.forEach((s) => keep(join(publicImages, "products", cat.slug, s.slug)));
}

// 2. Reference library (not published) ------------------------------------------------------------
// product_type (lower case) or title keyword -> [category, subcategory, group]
const gift = ["industrial-retail-packaging", "gift-and-festive"];
const rules = [
  [(p) => /hamper/.test(p.type) || /hamper/.test(p.title), [...gift, p => /jar/.test(p.type) ? "jar-hamper-boxes" : /wrapstyle/.test(p.type) ? "wrapstyle-boxes" : /corrugated/.test(p.type) ? "corrugated-hamper-boxes" : "hamper-boxes"]],
  [(p) => /^cupcake/.test(p.type), ["food-packaging", "bakery-desserts", "cupcake-muffin-boxes"]],
  [(p) => /^chocolate/.test(p.type), ["food-packaging", "bakery-desserts", "chocolate-truffle-boxes"]],
  [(p) => /^brownie/.test(p.type), ["food-packaging", "bakery-desserts", "brownie-donut-boxes"]],
  [(p) => /^macaron/.test(p.type), ["food-packaging", "bakery-desserts", "macaron-boxes"]],
  [(p) => /^cookie/.test(p.type), ["food-packaging", "bakery-desserts", "cookie-boxes"]],
  [(p) => /^pastry/.test(p.type), ["food-packaging", "bakery-desserts", "pastry-boxes"]],
  [(p) => /^cakesicle/.test(p.type), ["food-packaging", "bakery-desserts", "cakesicle-boxes"]],
  [(p) => /^mithai/.test(p.type), ["food-packaging", "bakery-desserts", "mithai-boxes"]],
  [(p) => /^(cake|bakery) box/.test(p.type), ["food-packaging", "bakery-desserts", "cake-boxes"]],
  [(p) => /^cake bases/.test(p.type), ["food-service-essentials", "service-accessories", "cake-bases"]],
  [(p) => /^butter paper/.test(p.type), ["food-service-essentials", "butter-greaseproof-paper", "butter-paper"]],
  [(p) => /^ziplock/.test(p.type), ["paper-bags-pouches", "paper-pouches", "ziplock-pouches"]],
  [(p) => /^cake bag/.test(p.type), ["paper-bags-pouches", "shopping-bags", "cake-bags"]],
  [(p) => /^paper bag/.test(p.type) && /burger|sandwich/.test(p.title), ["paper-bags-pouches", "takeaway-bags", "burger-sandwich-bags"]],
  [(p) => /^paper bag/.test(p.type), ["paper-bags-pouches", "shopping-bags", "paper-gift-bags"]],
  [(p) => /^envelope/.test(p.type), [...gift, "gift-card-envelopes"]],
  [(p) => /^tags/.test(p.type), [...gift, "tags"]],
  [(p) => /^favor|^favour/.test(p.type), [...gift, "favour-boxes"]],
  [(p) => /^paper pillow/.test(p.type), [...gift, "pillow-boxes"]],
  [(p) => /^soap/.test(p.type), [...gift, "soap-boxes"]],
  [(p) => /wraps? for burger/.test(p.title.toLowerCase()), ["food-service-essentials", "food-wrapping", "burger-sandwich-wraps"]],
  [(p) => /burger|sandwich/.test(p.title.toLowerCase()), ["food-packaging", "pizza-fast-food", "burger-sandwich-boxes"]],
];

function classify(product) {
  const p = {
    type: (product.product_type ?? "").toLowerCase().trim(),
    title: (product.title ?? "").toLowerCase().trim(),
  };
  for (const [test, target] of rules) {
    if (test(p)) return target.map((t) => (typeof t === "function" ? t(p) : t));
  }
  return ["_unsorted", "other", "other"];
}

const slug = (s) =>
  String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const products = JSON.parse(readFileSync(join(srcDir, "products.json"), "utf8"));
const index = [];
const counts = {};
let missing = 0;

for (const product of products) {
  const [category, subcategory, group] = classify(product);
  const folder = join(refRoot, category, subcategory, group);
  if (product.images?.length) mkdirSync(folder, { recursive: true });
  const sku = product.variants?.[0]?.sku ?? null;
  const sizes = (product.options ?? []).flatMap((o) => o.values ?? []).slice(0, 12);

  (product.images ?? []).forEach((img, i) => {
    const from = join(srcDir, img.local_file);
    if (!existsSync(from)) {
      missing++;
      return;
    }
    const name = `${product.handle}_${String(i + 1).padStart(2, "0")}${extname(from).toLowerCase()}`;
    const to = join(folder, name);
    copyFileSync(from, to, constants.COPYFILE_FICLONE);
    index.push({
      file: to.replace(`${root}/`, ""),
      category,
      subcategory,
      group,
      view: i + 1,
      title: product.title,
      handle: product.handle,
      product_type: product.product_type,
      sku,
      options: sizes,
      source_url: product.url,
      keywords: [...new Set([category, subcategory, group, product.title, product.product_type, ...sizes].filter(Boolean).flatMap((s) => slug(s).split("-")))]
        .filter((k) => k.length > 1),
    });
  });
  const key = `${category}/${subcategory}/${group}`;
  counts[key] = (counts[key] ?? 0) + (product.images?.length ?? 0);
}

writeFileSync(join(refRoot, "index.json"), JSON.stringify({ generated_at: new Date().toISOString(), source: "https://schmancy.in (scraped catalogue, reference only)", total: index.length, counts, images: index }, null, 1));
writeFileSync(
  join(refRoot, "README.md"),
  `# Reference photos (not for publishing)

Product photos from the scraped schmancy.in catalogue, sorted into the same category folders as our own catalogue.

- Use them to see how other pack shots are framed, lit and named.
- Do **not** copy them into \`public/\` or use them on the site. They belong to another business.
- Find an image: \`node scripts/image-search.mjs burger box\`
- Folders: \`<category>/<subcategory>/<group>/<product-handle>_<view>.<ext>\`
- \`index.json\` lists every file with its title, SKU, sizes and source product URL.

Rebuild with \`node scripts/build-image-library.mjs\`.
`,
);

console.log(`Own tree: ${publicImages.replace(root + "/", "")}`);
console.log(`Reference images: ${index.length} (missing source files: ${missing})`);
for (const [k, v] of Object.entries(counts).sort()) console.log(String(v).padStart(5), k);
