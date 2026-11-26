#!/usr/bin/env node
// Validates data/catalogue/*.csv (schema §12 checklist) and generates:
//   src/generated/catalogue.json            — Catalogue (src/lib/catalogue/types.ts)
//   data/catalogue/reports/exceptions.md    — needs_review queue, conflicts, anomalies
//   data/catalogue/reports/dedup-report.md  — merges / non-merges with rationale
//   data/catalogue/reports/mapping-report.csv — source_id → product_id → variant_id → status
// Exits non-zero when validation fails; the JSON is only written after the CSVs pass.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data/catalogue");
const REPORTS = path.join(DATA, "reports");
const OUT_JSON = path.join(ROOT, "src/generated/catalogue.json");

// ---------------------------------------------------------------------------
// CSV loading
// ---------------------------------------------------------------------------

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

const HEADERS = {
  "categories.csv": ["category_id", "name", "slug", "parent_category_id", "description", "display_order", "is_active"],
  "products.csv": [
    "product_id", "product_name", "slug", "primary_subcategory_id", "short_description", "long_description", "product_type",
    "material_family", "food_contact_status", "brand_or_range", "is_customisable", "is_active", "source_confidence",
    "internal_notes", "related_product_ids",
  ],
  "variants.csv": [
    "variant_id", "product_id", "variant_name", "variant_code", "capacity_value", "capacity_unit", "length_value", "width_value",
    "height_value", "dimension_unit", "diameter_value", "diameter_unit", "dimensions_text", "material", "gsm", "ply", "flute",
    "colour", "wall_type", "lid_included", "lid_compatibility", "window_type", "pack_quantity", "minimum_order_quantity",
    "is_active", "variant_notes",
  ],
  "supplier_offers.csv": [
    "supplier_offer_id", "variant_id", "supplier_id", "supplier_name", "supplier_product_name", "supplier_product_code",
    "supplier_material", "supplier_dimensions", "supplier_gsm", "supplier_pack_quantity", "price_value", "price_currency",
    "price_unit", "moq", "source_id", "verification_status",
  ],
  "product_category_map.csv": ["product_id", "category_id", "placement_type"],
  "media.csv": ["media_id", "owner_type", "owner_id", "media_url_or_path", "media_role", "source", "rights_status", "alt_text"],
  "source_records.csv": ["source_id", "source_name", "source_product_name", "source_file_or_url", "product_id", "variant_id", "mapping_status", "mapping_notes"],
};

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

function load(file) {
  const p = path.join(DATA, file);
  if (!fs.existsSync(p)) { err(file, "file missing"); return []; }
  const [header, ...rows] = parseCsv(fs.readFileSync(p, "utf8"));
  const want = HEADERS[file];
  if (JSON.stringify(header) !== JSON.stringify(want)) {
    err(file, `header mismatch\n    got  ${header?.join(",")}\n    want ${want.join(",")}`);
    return [];
  }
  return rows.map((cells, i) => {
    if (cells.length !== want.length) err(file, `row ${i + 2} has ${cells.length} cells, expected ${want.length}`);
    return Object.fromEntries(want.map((h, j) => [h, (cells[j] ?? "").trim()]));
  });
}

const categories = load("categories.csv");
const products = load("products.csv");
const variants = load("variants.csv");
const offers = load("supplier_offers.csv");
const placements = load("product_category_map.csv");
const media = load("media.csv");
const sources = load("source_records.csv");

// ---------------------------------------------------------------------------
// Validation (schema §12)
// ---------------------------------------------------------------------------

const BOOL = new Set(["TRUE", "FALSE"]);
const SOURCE_CONFIDENCE = new Set(["verified", "source_stated", "inferred", "needs_review"]);
const VERIFICATION = new Set(["unverified", "source_stated", "verified", "needs_review"]);
const MAPPING = new Set(["mapped", "needs_review", "excluded"]);
const FOOD_CONTACT = new Set(["", "confirmed", "not_confirmed", "not_applicable"]);
const PLACEMENT = new Set(["primary", "secondary"]);
const OWNER = new Set(["product", "variant"]);
const ROLE = new Set(["primary", "gallery", "packaging_detail", "dimension_diagram"]);
const RIGHTS = new Set(["owned", "licensed", "permission_pending", "unknown"]);
const CAPACITY_UNITS = new Set(["ml", "L", "oz", "kg", "g"]);
const DIMENSION_UNITS = new Set(["mm", "cm", "in", "m"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NUMBER = /^-?\d+(?:\.\d+)?$/;
const PLACEHOLDER = /^(n\/?a|na|not stated|not specified.*|unknown|none stated|tbd|-|—|\?)$/i;
const SIZE_LIST = /\d\s*(?:ml|l|oz|mm|cm|in|inch|kg|g)?\s*,\s*\d/i;

function unique(file, rows, key) {
  const seen = new Set();
  for (const r of rows) {
    if (!r[key]) err(file, `blank ${key}`);
    else if (seen.has(r[key])) err(file, `duplicate ${key} ${r[key]}`);
    seen.add(r[key]);
  }
}
function required(file, rows, keys, idKey) {
  for (const r of rows) for (const k of keys) if (!r[k]) err(file, `${r[idKey] || "(row)"}: required field ${k} is blank`);
}
function vocab(file, rows, key, set, idKey, allowBlank = false) {
  for (const r of rows) {
    if (allowBlank && r[key] === "") continue;
    if (!set.has(r[key])) err(file, `${r[idKey]}: ${key} "${r[key]}" not in {${[...set].filter(Boolean).join(", ")}}`);
  }
}

// IDs unique within their file (+ product slugs).
unique("categories.csv", categories, "category_id");
unique("categories.csv", categories, "slug");
unique("products.csv", products, "product_id");
unique("products.csv", products, "slug");
unique("variants.csv", variants, "variant_id");
unique("supplier_offers.csv", offers, "supplier_offer_id");
unique("media.csv", media, "media_id");
unique("source_records.csv", sources, "source_id");

required("categories.csv", categories, ["name", "slug", "display_order", "is_active"], "category_id");
required("products.csv", products, ["product_name", "slug", "primary_subcategory_id", "is_customisable", "is_active", "source_confidence"], "product_id");
required("variants.csv", variants, ["product_id", "variant_name", "is_active"], "variant_id");
required("supplier_offers.csv", offers, ["variant_id", "supplier_id", "supplier_name", "supplier_product_name", "source_id", "verification_status"], "supplier_offer_id");
required("source_records.csv", sources, ["source_name", "source_product_name", "mapping_status"], "source_id");
required("product_category_map.csv", placements, ["product_id", "category_id", "placement_type"], "product_id");

for (const c of categories) {
  if (!SLUG.test(c.slug)) err("categories.csv", `${c.category_id}: slug "${c.slug}" is not URL-safe`);
  if (!/^\d+$/.test(c.display_order)) err("categories.csv", `${c.category_id}: display_order "${c.display_order}" is not an integer`);
}
for (const p of products) if (!SLUG.test(p.slug)) err("products.csv", `${p.product_id}: slug "${p.slug}" is not URL-safe`);

vocab("categories.csv", categories, "is_active", BOOL, "category_id");
vocab("products.csv", products, "is_customisable", BOOL, "product_id");
vocab("products.csv", products, "is_active", BOOL, "product_id");
vocab("products.csv", products, "source_confidence", SOURCE_CONFIDENCE, "product_id");
vocab("products.csv", products, "food_contact_status", FOOD_CONTACT, "product_id", true);
vocab("variants.csv", variants, "is_active", BOOL, "variant_id");
vocab("variants.csv", variants, "lid_included", BOOL, "variant_id", true);
vocab("supplier_offers.csv", offers, "verification_status", VERIFICATION, "supplier_offer_id");
vocab("source_records.csv", sources, "mapping_status", MAPPING, "source_id");
vocab("product_category_map.csv", placements, "placement_type", PLACEMENT, "product_id");
vocab("media.csv", media, "owner_type", OWNER, "media_id");
vocab("media.csv", media, "media_role", ROLE, "media_id");
vocab("media.csv", media, "rights_status", RIGHTS, "media_id");

const catById = new Map(categories.map((c) => [c.category_id, c]));
const productById = new Map(products.map((p) => [p.product_id, p]));
const variantById = new Map(variants.map((v) => [v.variant_id, v]));
const sourceById = new Map(sources.map((s) => [s.source_id, s]));

// Category hierarchy: two levels; subcategories point at a top-level category.
for (const c of categories) {
  if (!c.parent_category_id) continue;
  const parent = catById.get(c.parent_category_id);
  if (!parent) err("categories.csv", `${c.category_id}: parent ${c.parent_category_id} does not exist`);
  else if (parent.parent_category_id) err("categories.csv", `${c.category_id}: parent ${parent.category_id} is not a top-level category`);
}
const isSubcategory = (id) => Boolean(catById.get(id)?.parent_category_id);

// Products: primary subcategory exists and rolls up to a top-level category; inactive subcategory ⇒ inactive product.
for (const p of products) {
  const sub = catById.get(p.primary_subcategory_id);
  if (!sub) { err("products.csv", `${p.product_id}: primary_subcategory_id ${p.primary_subcategory_id} does not exist`); continue; }
  if (!isSubcategory(sub.category_id)) {
    err("products.csv", `${p.product_id}: primary_subcategory_id ${sub.category_id} is a top-level category, not a subcategory`);
    continue;
  }
  const parent = catById.get(sub.parent_category_id);
  if (p.is_active === "TRUE" && (sub.is_active !== "TRUE" || parent?.is_active !== "TRUE")) {
    err("products.csv", `${p.product_id}: active product placed in inactive category ${sub.category_id}`);
  }
  if (p.food_contact_status === "confirmed" && p.source_confidence !== "verified") {
    err("products.csv", `${p.product_id}: food_contact_status=confirmed requires source_confidence=verified`);
  }
  if (SIZE_LIST.test(p.product_name)) err("products.csv", `${p.product_id}: product_name lists multiple sizes — use variant rows`);
  for (const rid of p.related_product_ids ? p.related_product_ids.split(";") : []) {
    if (!productById.has(rid)) err("products.csv", `${p.product_id}: related_product_id ${rid} does not exist`);
    if (rid === p.product_id) err("products.csv", `${p.product_id}: related to itself`);
  }
}

// Category map: one primary row equal to primary_subcategory_id; placements point at subcategories; no duplicates.
{
  const seen = new Set();
  const primaryCount = new Map();
  for (const m of placements) {
    const key = `${m.product_id}|${m.category_id}`;
    if (seen.has(key)) err("product_category_map.csv", `duplicate placement ${key}`);
    seen.add(key);
    const p = productById.get(m.product_id);
    if (!p) { err("product_category_map.csv", `product ${m.product_id} does not exist`); continue; }
    if (!catById.has(m.category_id)) err("product_category_map.csv", `${m.product_id}: category ${m.category_id} does not exist`);
    else if (!isSubcategory(m.category_id)) err("product_category_map.csv", `${m.product_id}: ${m.category_id} is not a subcategory`);
    if (m.placement_type === "primary") {
      primaryCount.set(m.product_id, (primaryCount.get(m.product_id) ?? 0) + 1);
      if (m.category_id !== p.primary_subcategory_id) err("product_category_map.csv", `${m.product_id}: primary placement ${m.category_id} ≠ products.csv ${p.primary_subcategory_id}`);
    }
  }
  for (const p of products) {
    if (primaryCount.get(p.product_id) !== 1) err("product_category_map.csv", `${p.product_id}: expected exactly one primary placement, found ${primaryCount.get(p.product_id) ?? 0}`);
  }
}

// Variants: FK, numeric fields, units, no comma-separated sizes, no placeholder text.
const NUMERIC_VARIANT = ["capacity_value", "length_value", "width_value", "height_value", "diameter_value", "minimum_order_quantity"];
const TEXT_SPEC_VARIANT = ["dimensions_text", "material", "gsm", "flute", "colour", "wall_type", "window_type", "pack_quantity"];
for (const v of variants) {
  const id = v.variant_id;
  if (!productById.has(v.product_id)) err("variants.csv", `${id}: product_id ${v.product_id} does not exist`);
  if (SIZE_LIST.test(v.variant_name)) err("variants.csv", `${id}: variant_name "${v.variant_name}" holds a comma-separated size list`);
  for (const k of NUMERIC_VARIANT) {
    if (v[k] && !NUMBER.test(v[k])) err("variants.csv", `${id}: ${k} "${v[k]}" is not numeric (one value per row)`);
    if (v[k] === "0") warn("variants.csv", `${id}: ${k} is 0 — confirm this is a real value`);
  }
  if (v.ply && !/^\d+$/.test(v.ply)) err("variants.csv", `${id}: ply "${v.ply}" is not an integer`);
  for (const k of TEXT_SPEC_VARIANT) if (PLACEHOLDER.test(v[k])) err("variants.csv", `${id}: ${k} holds placeholder "${v[k]}" — leave unknown values blank`);
  if (v.capacity_value && !v.capacity_unit) err("variants.csv", `${id}: capacity_value without capacity_unit`);
  if (!v.capacity_value && v.capacity_unit) err("variants.csv", `${id}: capacity_unit without capacity_value`);
  if (v.capacity_unit && !CAPACITY_UNITS.has(v.capacity_unit)) err("variants.csv", `${id}: capacity_unit "${v.capacity_unit}" not allowed`);
  const hasLWH = v.length_value || v.width_value || v.height_value;
  if (hasLWH && !v.dimension_unit) err("variants.csv", `${id}: L/W/H values without dimension_unit`);
  if (!hasLWH && v.dimension_unit) err("variants.csv", `${id}: dimension_unit without L/W/H values`);
  if (v.dimension_unit && !DIMENSION_UNITS.has(v.dimension_unit)) err("variants.csv", `${id}: dimension_unit "${v.dimension_unit}" not allowed`);
  if (v.diameter_value && !v.diameter_unit) err("variants.csv", `${id}: diameter_value without diameter_unit`);
  if (!v.diameter_value && v.diameter_unit) err("variants.csv", `${id}: diameter_unit without diameter_value`);
  if (v.diameter_unit && !DIMENSION_UNITS.has(v.diameter_unit)) err("variants.csv", `${id}: diameter_unit "${v.diameter_unit}" not allowed`);
  if (v.dimension_unit && v.diameter_unit && v.dimension_unit !== v.diameter_unit) {
    err("variants.csv", `${id}: dimension_unit ${v.dimension_unit} ≠ diameter_unit ${v.diameter_unit} (JSON dimensions carry one unit)`);
  }
  for (const lid of v.lid_compatibility ? v.lid_compatibility.split(";") : []) {
    if (!variantById.has(lid)) err("variants.csv", `${id}: lid_compatibility ${lid} is not a variant_id`);
  }
}

// Supplier offers: FK; numeric price/moq; not attached to excluded sources; no placeholders.
const offersByVariant = new Map();
for (const o of offers) {
  const id = o.supplier_offer_id;
  if (!variantById.has(o.variant_id)) err("supplier_offers.csv", `${id}: variant_id ${o.variant_id} does not exist`);
  if (!/^SUP-[A-Z]+$/.test(o.supplier_id)) err("supplier_offers.csv", `${id}: supplier_id "${o.supplier_id}" is not a SUP-* id`);
  const src = sourceById.get(o.source_id);
  if (!src) err("supplier_offers.csv", `${id}: source_id ${o.source_id} does not exist`);
  else {
    if (src.mapping_status === "excluded") err("supplier_offers.csv", `${id}: references excluded source ${src.source_id}`);
    if (src.variant_id !== o.variant_id) err("supplier_offers.csv", `${id}: variant ${o.variant_id} ≠ source record variant ${src.variant_id}`);
  }
  for (const k of ["price_value", "moq"]) if (o[k] && !NUMBER.test(o[k])) err("supplier_offers.csv", `${id}: ${k} "${o[k]}" is not numeric`);
  if (o.price_value && !o.price_currency) err("supplier_offers.csv", `${id}: price_value without price_currency`);
  for (const k of ["supplier_material", "supplier_dimensions", "supplier_gsm", "supplier_pack_quantity"]) {
    if (PLACEHOLDER.test(o[k])) err("supplier_offers.csv", `${id}: ${k} holds placeholder "${o[k]}" — leave blank`);
  }
  if (!offersByVariant.has(o.variant_id)) offersByVariant.set(o.variant_id, []);
  offersByVariant.get(o.variant_id).push(o);
}

// No silent overwrite: differing supplier-specific specs within one variant are surfaced for review.
const specDifferences = [];
for (const [vid, list] of offersByVariant) {
  for (const k of ["supplier_dimensions", "supplier_gsm", "supplier_material", "supplier_pack_quantity"]) {
    const values = [...new Set(list.map((o) => o[k]).filter(Boolean))];
    if (values.length > 1) specDifferences.push({ variant_id: vid, field: k, values: list.filter((o) => o[k]).map((o) => `${o.supplier_id}: ${o[k]}`) });
  }
}

// Source records: every record resolved or flagged.
const sourcesByVariant = new Map();
const sourcesByProduct = new Map();
for (const s of sources) {
  const id = s.source_id;
  if (s.mapping_status === "mapped" && !s.product_id) err("source_records.csv", `${id}: mapped without product_id`);
  if (s.mapping_status === "excluded" && (s.product_id || s.variant_id)) err("source_records.csv", `${id}: excluded record must not map to a product/variant`);
  if (s.mapping_status !== "mapped" && !s.mapping_notes) err("source_records.csv", `${id}: ${s.mapping_status} record needs a reason in mapping_notes`);
  if (s.product_id && !productById.has(s.product_id)) err("source_records.csv", `${id}: product_id ${s.product_id} does not exist`);
  if (s.variant_id) {
    const v = variantById.get(s.variant_id);
    if (!v) err("source_records.csv", `${id}: variant_id ${s.variant_id} does not exist`);
    else if (v.product_id !== s.product_id) err("source_records.csv", `${id}: variant ${s.variant_id} belongs to ${v.product_id}, not ${s.product_id}`);
    if (!sourcesByVariant.has(s.variant_id)) sourcesByVariant.set(s.variant_id, []);
    sourcesByVariant.get(s.variant_id).push(s);
  }
  if (s.product_id) {
    if (!sourcesByProduct.has(s.product_id)) sourcesByProduct.set(s.product_id, []);
    sourcesByProduct.get(s.product_id).push(s);
  }
}
for (const p of products) if (!sourcesByProduct.has(p.product_id)) err("products.csv", `${p.product_id}: no source record supports this product`);
for (const v of variants) {
  const list = sourcesByVariant.get(v.variant_id) ?? [];
  if (!list.length) err("variants.csv", `${v.variant_id}: no source record supports this variant`);
  if (v.is_active === "TRUE" && !list.some((s) => s.mapping_status === "mapped")) {
    err("variants.csv", `${v.variant_id}: active variant has no mapped source record (needs_review items must not publish)`);
  }
  if (v.is_active === "TRUE" && productById.get(v.product_id)?.is_active !== "TRUE") warn("variants.csv", `${v.variant_id}: active variant under inactive product`);
}

// Media: owner exists, path present and resolvable when local, rights recorded.
for (const m of media) {
  const id = m.media_id;
  const owners = m.owner_type === "product" ? productById : variantById;
  if (!owners.has(m.owner_id)) err("media.csv", `${id}: ${m.owner_type} ${m.owner_id} does not exist`);
  if (!m.media_url_or_path) err("media.csv", `${id}: media_url_or_path is blank`);
  else if (m.media_url_or_path.startsWith("/") && !fs.existsSync(path.join(ROOT, "public", m.media_url_or_path))) {
    err("media.csv", `${id}: ${m.media_url_or_path} does not exist under public/`);
  } else if (!m.media_url_or_path.startsWith("/") && !/^https?:\/\//.test(m.media_url_or_path)) {
    err("media.csv", `${id}: media_url_or_path must be a /public path or http(s) URL`);
  }
  if (!m.rights_status) err("media.csv", `${id}: rights_status not recorded`);
}

// ---------------------------------------------------------------------------
// Counts
// ---------------------------------------------------------------------------

const activeCats = categories.filter((c) => c.is_active === "TRUE");
const activeProducts = products.filter((p) => p.is_active === "TRUE");
const activeProductIds = new Set(activeProducts.map((p) => p.product_id));
const activeVariants = variants.filter((v) => v.is_active === "TRUE" && activeProductIds.has(v.product_id));
const activeVariantIds = new Set(activeVariants.map((v) => v.variant_id));
const activeOffers = offers.filter((o) => activeVariantIds.has(o.variant_id));
const statusCount = (st) => sources.filter((s) => s.mapping_status === st).length;
const unresolved = statusCount("needs_review");

const counts = {
  categories: activeCats.filter((c) => !c.parent_category_id).length,
  subcategories: activeCats.filter((c) => c.parent_category_id).length,
  product_families: activeProducts.length,
  variants: activeVariants.length,
  supplier_offers: activeOffers.length,
  media: media.filter((m) => (m.owner_type === "product" ? activeProductIds : activeVariantIds).has(m.owner_id)).length,
  source_records: sources.length,
  unresolved_source_records: unresolved,
};

console.log("build-catalogue: validation");
console.log(`  categories       ${counts.categories} published top-level / ${categories.filter((c) => !c.parent_category_id).length} total`);
console.log(`  subcategories    ${counts.subcategories} published / ${categories.filter((c) => c.parent_category_id).length} total`);
console.log(`  product families ${counts.product_families} published / ${products.length} total`);
console.log(`  variants         ${counts.variants} published / ${variants.length} total`);
console.log(`  supplier offers  ${counts.supplier_offers} published / ${offers.length} total`);
console.log(`  media            ${counts.media} / ${media.length} total`);
console.log(`  source records   ${sources.length} (mapped ${statusCount("mapped")}, needs_review ${unresolved}, excluded ${statusCount("excluded")})`);
console.log(`  unresolved       ${unresolved}`);
console.log(`  warnings         ${warnings.length + specDifferences.length} (${specDifferences.length} cross-offer spec differences → exceptions.md)`);

if (errors.length) {
  console.error(`\n✗ ${errors.length} validation error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// JSON
// ---------------------------------------------------------------------------

const orNull = (s) => (s === "" || s === undefined ? null : s);
const num = (s) => (s === "" ? null : Number(s));
const bool = (s) => (s === "TRUE" ? true : s === "FALSE" ? false : null);
const list = (s) => (s ? s.split(";").map((x) => x.trim()).filter(Boolean) : []);

const secondaryByProduct = new Map();
for (const m of placements) {
  if (m.placement_type !== "secondary") continue;
  if (!secondaryByProduct.has(m.product_id)) secondaryByProduct.set(m.product_id, []);
  secondaryByProduct.get(m.product_id).push(m.category_id);
}

// Related products: products.csv related_product_ids + lid_compatibility links in both directions.
const related = new Map(products.map((p) => [p.product_id, new Set(list(p.related_product_ids))]));
for (const v of variants) {
  for (const lid of list(v.lid_compatibility)) {
    const lidProduct = variantById.get(lid).product_id;
    if (lidProduct === v.product_id) continue;
    related.get(v.product_id).add(lidProduct);
    related.get(lidProduct).add(v.product_id);
  }
}

const mediaFor = (productId, variantIds) =>
  media
    .filter((m) => (m.owner_type === "product" && m.owner_id === productId) || (m.owner_type === "variant" && variantIds.has(m.owner_id)))
    .map((m) => ({
      media_id: m.media_id,
      owner_type: m.owner_type,
      owner_id: m.owner_id,
      media_url_or_path: m.media_url_or_path,
      media_role: m.media_role,
      alt_text: orNull(m.alt_text),
      source: orNull(m.source),
      rights_status: m.rights_status,
    }));

function dimensions(v) {
  const d = {};
  if (v.length_value) d.length = Number(v.length_value);
  if (v.width_value) d.width = Number(v.width_value);
  if (v.height_value) d.height = Number(v.height_value);
  if (v.diameter_value) d.diameter = Number(v.diameter_value);
  if (!Object.keys(d).length) return null;
  return { ...d, unit: v.dimension_unit || v.diameter_unit };
}

const catalogue = {
  generated_at: new Date().toISOString(),
  counts,
  categories: categories.map((c) => ({
    category_id: c.category_id,
    name: c.name,
    slug: c.slug,
    parent_category_id: orNull(c.parent_category_id),
    description: orNull(c.description),
    display_order: Number(c.display_order),
    is_active: c.is_active === "TRUE",
  })),
  products: products.map((p) => {
    const vs = variants.filter((v) => v.product_id === p.product_id);
    return {
      product_id: p.product_id,
      product_name: p.product_name,
      slug: p.slug,
      category: { category_id: catById.get(p.primary_subcategory_id).parent_category_id, subcategory_id: p.primary_subcategory_id },
      secondary_subcategory_ids: secondaryByProduct.get(p.product_id) ?? [],
      short_description: orNull(p.short_description),
      long_description: orNull(p.long_description),
      product_type: orNull(p.product_type),
      material_family: orNull(p.material_family),
      food_contact_status: orNull(p.food_contact_status),
      brand_or_range: orNull(p.brand_or_range),
      is_customisable: p.is_customisable === "TRUE",
      is_active: p.is_active === "TRUE",
      source_confidence: p.source_confidence,
      related_product_ids: [...related.get(p.product_id)],
      variants: vs.map((v) => ({
        variant_id: v.variant_id,
        variant_name: v.variant_name,
        variant_code: orNull(v.variant_code),
        capacity: v.capacity_value ? { value: Number(v.capacity_value), unit: v.capacity_unit } : null,
        dimensions: dimensions(v),
        dimensions_text: orNull(v.dimensions_text),
        material: orNull(v.material),
        gsm: orNull(v.gsm),
        ply: num(v.ply),
        flute: orNull(v.flute),
        colour: orNull(v.colour),
        wall_type: orNull(v.wall_type),
        lid_included: bool(v.lid_included),
        lid_compatibility: list(v.lid_compatibility),
        window_type: orNull(v.window_type),
        pack_quantity: orNull(v.pack_quantity),
        minimum_order_quantity: num(v.minimum_order_quantity),
        variant_notes: orNull(v.variant_notes),
        is_active: v.is_active === "TRUE",
        supplier_offers: (offersByVariant.get(v.variant_id) ?? []).map((o) => ({
          supplier_offer_id: o.supplier_offer_id,
          supplier_id: o.supplier_id,
          supplier_name: o.supplier_name,
          supplier_product_name: o.supplier_product_name,
          supplier_product_code: orNull(o.supplier_product_code),
          supplier_material: orNull(o.supplier_material),
          supplier_dimensions: orNull(o.supplier_dimensions),
          supplier_gsm: orNull(o.supplier_gsm),
          supplier_pack_quantity: orNull(o.supplier_pack_quantity),
          price_value: num(o.price_value),
          price_currency: orNull(o.price_currency),
          price_unit: orNull(o.price_unit),
          moq: num(o.moq),
          source_id: o.source_id,
          verification_status: o.verification_status,
        })),
      })),
      media: mediaFor(p.product_id, new Set(vs.map((v) => v.variant_id))),
    };
  }),
};

fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, `${JSON.stringify(catalogue, null, 2)}\n`, "utf8");

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

fs.mkdirSync(REPORTS, { recursive: true });
const md = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const catName = (id) => catById.get(id)?.name ?? id;
const productName = (id) => productById.get(id)?.product_name ?? "";
const variantName = (id) => variantById.get(id)?.variant_name ?? "";

// mapping-report.csv
{
  const header = ["source_id", "source_name", "source_product_name", "product_id", "product_name", "variant_id", "variant_name", "mapping_status", "mapping_notes"];
  const cell = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = sources.map((s) => [s.source_id, s.source_name, s.source_product_name, s.product_id, productName(s.product_id), s.variant_id, variantName(s.variant_id), s.mapping_status, s.mapping_notes].map(cell).join(","));
  fs.writeFileSync(path.join(REPORTS, "mapping-report.csv"), `${[header.join(","), ...rows].join("\n")}\n`, "utf8");
}

// exceptions.md
{
  const out = [];
  out.push("# Catalogue exceptions & review queue", "");
  out.push(`Generated by \`scripts/build-catalogue.mjs\` at ${catalogue.generated_at}. Regenerate with \`npm run catalogue\`.`, "");
  out.push("## Totals", "");
  out.push(`- Product families: ${products.length} total, ${activeProducts.length} published`);
  out.push(`- Variants: ${variants.length} total, ${activeVariants.length} published`);
  out.push(`- Supplier offers: ${offers.length} total, ${activeOffers.length} published`);
  out.push(`- Source records: ${sources.length} — mapped ${statusCount("mapped")}, needs_review ${unresolved}, excluded ${statusCount("excluded")}`);
  out.push(`- Media: ${media.length} (no images supplied; none fabricated)`, "");

  out.push("## 1. Needs-review queue (not published)", "");
  out.push("| Source | Listing | Mapped to | Reason |", "| --- | --- | --- | --- |");
  for (const s of sources.filter((x) => x.mapping_status === "needs_review")) {
    out.push(`| ${s.source_id} | ${md(s.source_product_name)} | ${s.product_id ? `${s.product_id} (${md(productName(s.product_id))})` : "— (held, not mapped)"} | ${md(s.mapping_notes)} |`);
  }
  out.push("");

  out.push("## 2. Inactive / unclassified product families", "");
  for (const p of products.filter((x) => x.is_active !== "TRUE")) {
    out.push(`- **${p.product_id} — ${p.product_name}** (${catName(p.primary_subcategory_id)}): ${p.internal_notes}`);
  }
  out.push("");

  out.push("## 3. Published families with caveats to confirm", "");
  const CAVEAT = /confirm|possible|anomal|not stated|inferred|atypical|not verified|retained because|navigation choice/i;
  for (const p of activeProducts.filter((x) => CAVEAT.test(x.internal_notes))) {
    out.push(`- **${p.product_id} — ${p.product_name}** (${catName(p.primary_subcategory_id)}): ${p.internal_notes}`);
  }
  out.push("");

  out.push("## 4. Source anomalies preserved as printed", "");
  for (const s of sources.filter((x) => /anomal/i.test(x.mapping_notes))) {
    out.push(`- ${s.source_id} → ${s.variant_id || s.product_id}: ${md(s.source_product_name)} — ${s.mapping_notes}`);
  }
  for (const v of variants.filter((x) => /as printed|unit not stated|not clarified/i.test(x.variant_notes) || /unit not stated/.test(x.dimensions_text))) {
    out.push(`- ${v.variant_id} (${v.variant_name}): ${[v.dimensions_text, v.variant_notes].filter(Boolean).join(" — ")}`);
  }
  out.push("");

  out.push("## 5. Supplier specs that differ within one variant (kept on separate offers)", "");
  out.push("Each supplier's value is stored on its own supplier offer; nothing was overwritten. Review whether these should stay merged.", "");
  if (!specDifferences.length) out.push("None.");
  for (const d of specDifferences) out.push(`- ${d.variant_id} (${variantName(d.variant_id)}) — ${d.field}: ${d.values.join("; ")}`);
  out.push("");

  out.push("## 6. Excluded source records (never published)", "");
  const byReason = new Map();
  for (const s of sources.filter((x) => x.mapping_status === "excluded")) {
    if (!byReason.has(s.mapping_notes)) byReason.set(s.mapping_notes, []);
    byReason.get(s.mapping_notes).push(`${s.source_id} ${s.source_product_name}`);
  }
  for (const [reason, items] of byReason) out.push(`- **${reason}** (${items.length}): ${items.join("; ")}`);
  out.push("");

  out.push("## 7. Empty subcategories / coverage notes", "");
  for (const c of activeCats.filter((x) => x.parent_category_id)) {
    const primary = activeProducts.filter((p) => p.primary_subcategory_id === c.category_id).length;
    const secondary = placements.filter((m) => m.placement_type === "secondary" && m.category_id === c.category_id && activeProductIds.has(m.product_id)).length;
    if (!primary) out.push(`- ${c.category_id} (${c.name}): no primary products; ${secondary} secondary placement(s).`);
  }
  out.push("");

  out.push("## 8. Validation warnings", "");
  if (!warnings.length) out.push("None.");
  for (const w of warnings) out.push(`- ${w}`);
  out.push("");
  fs.writeFileSync(path.join(REPORTS, "exceptions.md"), out.join("\n"), "utf8");
}

// dedup-report.md
{
  const out = [];
  out.push("# Deduplication & grouping report", "");
  out.push(`Generated by \`scripts/build-catalogue.mjs\` at ${catalogue.generated_at}.`, "");
  out.push("Rules applied (schema §11, taxonomy §4–§5, §8):", "");
  out.push("- One product family per physical form / function / construction; capacity, size, colour, wall, ply and print are variants.");
  out.push("- Cross-supplier listings share a variant only when no stated specification conflicts (e.g. both name-only at the same capacity and colour, or rows the source document itself merged). Otherwise each source gets its own, distinctly labelled variant.");
  out.push("- Numeric L/W/H/diameter are filled only where the source labels the axes (or a flat sheet/tag/label size, or a straw's diameter × length); top/bottom forms and unlabelled three-number sequences are kept verbatim in `dimensions_text`.");
  out.push("- Packing values are `pack_quantity`, never MOQ. No prices, MOQs, GSM, ply, flute, certifications or food-contact claims were added.");
  out.push("- Corrugated client additions: box styles are families; ply counts are variants; flute, wall, printing, use-case and industry descriptors map to a family without creating extra products.", "");

  const subs = categories.filter((c) => c.parent_category_id).sort((a, b) => {
    const pa = catById.get(a.parent_category_id), pb = catById.get(b.parent_category_id);
    return Number(pa.display_order) - Number(pb.display_order) || Number(a.display_order) - Number(b.display_order);
  });
  for (const sub of subs) {
    const ps = products.filter((p) => p.primary_subcategory_id === sub.category_id);
    if (!ps.length) continue;
    out.push(`## ${catName(sub.parent_category_id)} → ${sub.name}`, "");
    for (const p of ps) {
      const srcs = sourcesByProduct.get(p.product_id) ?? [];
      const bySupplier = {};
      for (const s of srcs) bySupplier[s.source_name] = (bySupplier[s.source_name] ?? 0) + 1;
      const vs = variants.filter((v) => v.product_id === p.product_id);
      out.push(`### ${p.product_id} — ${p.product_name}${p.is_active === "TRUE" ? "" : " (inactive)"}`, "");
      out.push(`- Source records: ${srcs.length} (${Object.entries(bySupplier).map(([k, v]) => `${k} ${v}`).join(", ")}); variants: ${vs.length}`);
      const sec = secondaryByProduct.get(p.product_id);
      if (sec?.length) out.push(`- Secondary placements: ${sec.map(catName).join(", ")}`);
      if (p.internal_notes) out.push(`- Rationale: ${p.internal_notes}`);
      const merged = vs.filter((v) => (sourcesByVariant.get(v.variant_id) ?? []).length > 1);
      for (const v of merged) {
        const ss = sourcesByVariant.get(v.variant_id);
        out.push(`- Merged variant **${v.variant_name}** (${v.variant_id}) ← ${ss.map((s) => `${s.source_id} "${s.source_product_name}"`).join("; ")}`);
      }
      const familyLevel = srcs.filter((s) => !s.variant_id);
      if (familyLevel.length) out.push(`- Family-level records (no variant): ${familyLevel.map((s) => `${s.source_id} "${s.source_product_name}"`).join("; ")}`);
      const nonMerge = [...new Set(srcs.map((s) => s.mapping_notes).filter((n) => /not merged|kept separate|separate variant|own variant|kept as/i.test(n)))];
      for (const n of nonMerge) out.push(`- Non-merge: ${n}`);
      out.push("");
    }
  }
  fs.writeFileSync(path.join(REPORTS, "dedup-report.md"), out.join("\n"), "utf8");
}

console.log(`\n✓ validation passed — wrote ${path.relative(ROOT, OUT_JSON)} and data/catalogue/reports/{exceptions.md,dedup-report.md,mapping-report.csv}`);
