#!/usr/bin/env node
// Appends the hand-maintained rows in data/additions/*.csv to the generated data/catalogue/*.csv.
// extract-catalogue.mjs rewrites data/catalogue/*.csv from the source document on every run, so anything
// added later (new product families, product photos) lives in data/additions/ and is applied after it.
// Run order: extract-catalogue -> apply-additions -> build-catalogue (see `npm run catalogue`).

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ADD = path.join(ROOT, "data/additions");
const OUT = path.join(ROOT, "data/catalogue");

for (const file of fs.readdirSync(ADD).filter((f) => f.endsWith(".csv")).sort()) {
  const add = fs.readFileSync(path.join(ADD, file), "utf8").replace(/\r\n/g, "\n");
  const target = path.join(OUT, file);
  if (!fs.existsSync(target)) throw new Error(`apply-additions: ${file} has no matching file in data/catalogue/`);
  const base = fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n");
  const addHeader = add.slice(0, add.indexOf("\n"));
  const baseHeader = base.slice(0, base.indexOf("\n"));
  if (addHeader !== baseHeader) throw new Error(`apply-additions: header mismatch in ${file}`);
  const rows = add.slice(add.indexOf("\n") + 1);
  if (!rows.trim()) continue;
  fs.writeFileSync(target, `${base.endsWith("\n") ? base : `${base}\n`}${rows}`, "utf8");
  console.log(`apply-additions: ${file} +${rows.trim().split("\n").length} lines`);
}
