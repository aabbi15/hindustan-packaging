// SEO lint for blog posts. Run before you commit:  npm run blog:check
// Errors (exit 1): missing fields, bad dates/categories, broken internal links.
// Warnings: lengths and structure that tend to rank and get cited better (from the seo, content-strategy and ai-seo skills).

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const dir = path.join(root, "content", "blog");
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")) : [];
const categories = [...fs.readFileSync(path.join(root, "src/lib/blog/categories.ts"), "utf8").matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]);
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/generated/catalogue.json"), "utf8"));
const productSlugs = new Set(catalogue.products.map((p) => p.slug));
const categorySlugs = new Set();
const subPaths = new Set();
for (const c of catalogue.categories) categorySlugs.add(c.slug);
// Subcategory routes are /products/<category>/<subcategory>; accept any known slug pair.
const topLevel = catalogue.categories.filter((c) => !c.parent_category_id);
for (const c of catalogue.categories.filter((c) => c.parent_category_id)) {
  const parent = catalogue.categories.find((p) => p.category_id === c.parent_category_id);
  if (parent) subPaths.add(`${parent.slug}/${c.slug}`);
}
void topLevel;

const slugs = new Set(files.map((f) => f.replace(/\.md$/, "")));
const staticRoutes = new Set(["/", "/products", "/custom-packaging", "/industries", "/how-we-work", "/about", "/contact", "/quote", "/blog"]);

let errors = 0;
let warnings = 0;
const dateOf = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ""));
const words = (s) => s.split(/\s+/).filter(Boolean).length;

function linkOk(href) {
  const url = href.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";
  if (staticRoutes.has(url)) return true;
  let m;
  if ((m = url.match(/^\/blog\/([^/]+)$/))) return slugs.has(m[1]) || ["page"].includes(m[1]);
  if ((m = url.match(/^\/blog\/category\/([^/]+)$/))) return categories.includes(m[1]);
  if ((m = url.match(/^\/product\/([^/]+)$/))) return productSlugs.has(m[1]);
  if ((m = url.match(/^\/products\/([^/]+)$/))) return categorySlugs.has(m[1]);
  if ((m = url.match(/^\/products\/([^/]+\/[^/]+)$/))) return subPaths.has(m[1]);
  return false;
}

for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  const { data, content } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
  const err = (m) => (errors++, console.log(`  ERROR  ${m}`));
  const warn = (m) => (warnings++, console.log(`  warn   ${m}`));
  console.log(`\n${file}`);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) err("file name must be lowercase words joined by hyphens");
  if (slug.length > 75) warn(`URL slug is ${slug.length} characters; keep it under 75`);
  for (const f of ["title", "description", "summary", "date", "category"]) if (!data[f]) err(`missing "${f}"`);
  if (JSON.stringify(data).includes("TODO") || content.includes("TODO")) err("still contains a TODO");
  if (data.date && !/^\d{4}-\d{2}-\d{2}$/.test(dateOf(data.date))) err('"date" must look like 2026-12-01');
  if (data.category && !categories.includes(data.category)) err(`unknown category "${data.category}" (${categories.join(", ")})`);

  const t = String(data.title ?? "");
  if (t.length > 70) warn(`title is ${t.length} characters; around 60 or fewer avoids cut-off in results`);
  const d = String(data.description ?? "");
  if (d && (d.length < 110 || d.length > 165)) warn(`description is ${d.length} characters; aim for 120-160`);
  const sw = words(String(data.summary ?? ""));
  if (sw && (sw < 25 || sw > 75)) warn(`summary is ${sw} words; aim for 40-60 so it works as a standalone answer`);
  if (!Array.isArray(data.faq) || data.faq.length < 2) warn("add at least 2 FAQ entries (questions buyers really ask)");
  if (!Array.isArray(data.related) || data.related.length < 2) warn("add 2+ related links (a product page and the quote form)");

  const bodyWords = words(content);
  if (bodyWords < 350) warn(`body is ${bodyWords} words; thin posts rarely add anything new. Aim for 450+`);
  if (!/^## /m.test(content)) warn("no H2 headings; structure the post so each section answers one question");
  if (/^# /m.test(content)) err("body contains an H1; the title is already the H1. Use ## for sections");
  if (!/^\|.*\|$/m.test(content) && !/^\d+\. /m.test(content)) warn("no table or numbered list; these are the easiest blocks for search and AI to lift");

  const links = [...content.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]);
  const all = [...links, ...(Array.isArray(data.related) ? data.related.map((r) => r.href) : [])];
  const internal = new Set(all);
  if (links.length < 3) warn(`only ${links.length} internal links in the body; link to products and related posts`);
  if (!all.some((h) => h.startsWith("/blog/") && h !== `/blog/${slug}`)) warn("link to at least one other blog post (builds topic clusters)");
  for (const href of internal) if (!linkOk(href)) err(`broken internal link: ${href}`);
  if (/\]\(https?:\/\/(www\.)?hindustanpackaging/i.test(content)) warn("use relative links for your own pages");
}

console.log(`\n${files.length} post(s), ${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
