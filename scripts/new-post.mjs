// Create a new blog post file with the SEO frontmatter filled in, dated one day after the latest existing post.
//
//   npm run new-post -- "How to pack glass bottles for courier" --category ecommerce-packaging
//   npm run new-post -- "Title" --category food-packaging --date 2026-12-05
//
// Categories: custom-boxes, ecommerce-packaging, food-packaging, buying-guides (see src/lib/blog/categories.ts).

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const dir = path.join(process.cwd(), "content", "blog");
const categories = [...fs.readFileSync(path.join(process.cwd(), "src/lib/blog/categories.ts"), "utf8").matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]);

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const title = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const category = flag("category");
let date = flag("date");

if (!title || !category || !categories.includes(category)) {
  console.error(`Usage: npm run new-post -- "Post title" --category <${categories.join("|")}> [--date YYYY-MM-DD]`);
  process.exit(1);
}

const slug = title
  .toLowerCase()
  .replace(/&/g, " and ")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .slice(0, 70)
  .replace(/-+$/, "");

fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${slug}.md`);
if (fs.existsSync(file)) {
  console.error(`content/blog/${slug}.md already exists.`);
  process.exit(1);
}

if (!date) {
  const ist = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const latest = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => String(matter(fs.readFileSync(path.join(dir, f), "utf8")).data.date instanceof Date ? matter(fs.readFileSync(path.join(dir, f), "utf8")).data.date.toISOString().slice(0, 10) : matter(fs.readFileSync(path.join(dir, f), "utf8")).data.date))
    .sort()
    .at(-1);
  const next = latest ? new Date(`${latest}T00:00:00Z`) : null;
  if (next) next.setUTCDate(next.getUTCDate() + 1);
  const nextStr = next ? next.toISOString().slice(0, 10) : ist;
  date = nextStr > ist ? nextStr : ist;
}

fs.writeFileSync(
  file,
  `---
title: "${title.replace(/"/g, '\\"')}"
# 120-160 characters. Say what the reader will learn. This is the snippet people see in Google.
description: "TODO"
# Goes live on this India date. Future dates stay hidden until the day arrives.
date: ${date}
category: ${category}
# The direct answer in 40-60 words. Shown in a box at the top and quoted by AI search. No fluff.
summary: "TODO"
faq:
  - q: "TODO a question a buyer really asks"
    a: "TODO a direct answer in one to three sentences."
  - q: "TODO second question"
    a: "TODO answer."
related:
  - label: "TODO product or page this post supports"
    href: "/products"
  - label: "Request a quote"
    href: "/quote"
---

Opening paragraph that does not repeat the summary: say who this is for and what they will be able to do.

## First section

Lead with the answer, then explain. Use a table for comparisons and a numbered list for steps.

## What to send us

Link to the [quote form](/quote) and one or two related posts or products.
`,
);

console.log(`Created content/blog/${slug}.md  (goes live ${date})`);
console.log("Next: fill in the TODOs, then run  npm run blog:check");
