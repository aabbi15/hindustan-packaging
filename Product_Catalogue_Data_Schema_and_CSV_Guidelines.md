Product Catalogue Data Schema & CSV Authoring Guidelines

Data contract for the agent preparing the structured product catalogue

# 1. Decision: CSV or JSON?

Use CSV as the human- and agent-friendly authoring/import format, but do
not force all information into one giant CSV. Use a small set of linked
CSV files as the source-of-truth handoff. Convert validated records into
nested JSON for the website/API.

| Format \| Best use \| Recommendation \|

| --- \| --- \| --- \|

| CSV \| Bulk editing, review, deduplication, spreadsheet workflows, QA
  \| Use for catalogue authoring and handoff. \|

| JSON \| Nested product objects, variants, image arrays, compatibility
  links, API payloads \| Generate from the validated CSVs; do not
  manually maintain two competing sources. \|

| One giant CSV \| Quick export only \| Avoid: repeats product data
  across variants and makes images/supplier offers difficult to model.
  \|

Recommended principle: CSV is the editable master; JSON is the generated
delivery format. If the website platform later requires a different
import format, generate it from the same canonical data.

# 2. Recommended file set

| File \| One row represents \| Purpose \|

| --- \| --- \| --- \|

| categories.csv \| One category/subcategory node \| Navigation
  hierarchy and category IDs. \|

| products.csv \| One customer-facing product family \| Name,
  description, category, media summary and general attributes. \|

| variants.csv \| One distinct sellable/configurable variant \| Size,
  capacity, dimensions, material/construction and SKU-level properties.
  \|

| supplier_offers.csv \| One supplier's offer/specification for a
  product variant \| Supplier, source name, supplier code,
  supplier-specific specs, MOQ and price if known. \|

| product_category_map.csv \| One product-to-category placement \|
  Supports additional navigation placements without duplicate products.
  \|

| media.csv \| One image/media asset \| Image URL/path, role, order,
  source and usage rights/status. \|

| source_records.csv \| One original source catalogue record \| Audit
  trail from source listing to canonical product/variant. \|

For a very small first pass, categories.csv, products.csv, variants.csv
and source_records.csv are the minimum. Add the remaining files as soon
as supplier offers, multiple placements or image management are needed.

# 3. Relationship model

| Relationship \| Rule \|

| --- \| --- \|

| Category → Subcategory \| A category node can have child nodes; use
  parent_category_id. \|

| Product → Primary category \| Each product has exactly one
  primary_subcategory_id (which rolls up to a main category). \|

| Product ↔ Additional categories \| Many-to-many through
  product_category_map.csv. \|

| Product → Variants \| One product family can have zero or many
  variants; each variant belongs to exactly one product_id. \|

| Variant → Supplier offers \| A variant can have multiple supplier
  offers; each offer references one variant_id. \|

| Product/Variant → Media \| Images can be attached at product level or
  variant level; use media.csv and explicit owner IDs. \|

| Source record → Canonical records \| Every source record maps to a
  product_id and, where identifiable, a variant_id; unresolved records
  are flagged. \|

# 4. Field dictionary: categories.csv

| Field \| Required? \| Meaning / rules \| Example \|

| --- \| --- \| --- \| --- \|

| category_id \| Yes \| Stable unique ID; never reuse after deletion. \|
  CAT-FOOD \|

| name \| Yes \| Customer-facing category/subcategory name. \| Food
  Packaging \|

| slug \| Yes \| Lowercase URL-safe slug. \| food-packaging \|

| parent_category_id \| No \| Blank for top-level; otherwise parent
  category ID. \| (blank) / CAT-FOOD \|

| description \| No \| Short customer-facing explanation. \| Packaging
  for takeaway and food service. \|

| display_order \| Yes \| Integer controlling navigation order. \| 1 \|

| is_active \| Yes \| TRUE/FALSE; whether visible on website. \| TRUE \|

# 5. Field dictionary: products.csv

| Field \| Required? \| Meaning / rules \| Example \|

| --- \| --- \| --- \| --- \|

| product_id \| Yes \| Stable unique product-family ID. One ID per
  customer-facing product page. \| PRD-BOWL-KRAFT-001 \|

| product_name \| Yes \| Clear customer-facing singular/family name; do
  not include every size in the name. \| Kraft Paper Bowl with Lid \|

| slug \| Yes \| Unique URL-safe product slug. \|
  kraft-paper-bowl-with-lid \|

| primary_subcategory_id \| Yes \| ID of the primary subcategory. \|
  SUB-BOWLS \|

| short_description \| Recommended \| One-sentence customer-facing
  summary; factual only. \| Kraft paper bowl supplied with a compatible
  lid. \|

| long_description \| No \| Additional factual description; do not
  invent claims. \| Available in multiple capacities. \|

| product_type \| Recommended \| Controlled product-form label. \|
  paper_bowl \|

| material_family \| No \| Broad material family where known. \|
  paperboard \|

| food_contact_status \| No \| Use verified values only: confirmed /
  not_confirmed / not_applicable. \| not_confirmed \|

| brand_or_range \| No \| Brand/range name if supplied. \| OneStop \|

| is_customisable \| Yes \| TRUE/FALSE; based on source/business
  confirmation. \| FALSE \|

| is_active \| Yes \| TRUE/FALSE; publish status. \| TRUE \|

| source_confidence \| Yes \| verified / source_stated / inferred /
  needs_review. Inference must be clearly marked. \| source_stated \|

| internal_notes \| No \| Internal-only caveats; never display
  automatically. \| Lid material needs confirmation. \|

# 6. Field dictionary: variants.csv

| Field \| Required? \| Meaning / rules \| Example \|

| --- \| --- \| --- \| --- \|

| variant_id \| Yes \| Stable unique ID for a configuration/SKU. \|
  VAR-BOWL-KRAFT-500 \|

| product_id \| Yes \| Parent product family ID. \| PRD-BOWL-KRAFT-001
  \|

| variant_name \| Yes \| Human-readable option label. \| 500 ml \|

| variant_code \| No \| Internal SKU/code if available; do not invent
  supplier codes. \| (blank) \|

| capacity_value \| No \| Numeric capacity only. \| 500 \|

| capacity_unit \| No \| ml, L, oz, etc. \| ml \|

| length_value \| No \| Numeric length; use one consistent unit per row.
  \| 115 \|

| width_value \| No \| Numeric width. \| 115 \|

| height_value \| No \| Numeric height. \| 60 \|

| dimension_unit \| No \| mm, cm or inch; explicitly state. \| mm \|

| diameter_value \| No \| Numeric diameter where applicable. \| 115 \|

| diameter_unit \| No \| mm or cm. \| mm \|

| material \| No \| Exact material description as source states. \|
  Kraft paper \|

| gsm \| No \| Numeric GSM if source supplies it. \| 300 \|

| ply \| No \| Board ply count where applicable. \| 5 \|

| flute \| No \| Flute construction where applicable. \| BC \|

| colour \| No \| Product colour or print base. \| Kraft \|

| wall_type \| No \| Single-wall/double-wall/ripple-wall etc. \|
  double_wall \|

| lid_included \| No \| TRUE/FALSE/unknown; do not infer from product
  photo. \| TRUE \|

| lid_compatibility \| No \| Linked lid variant ID(s) or compatibility
  code; use a separate relation if many-to-many. \| VAR-LID-115 \|

| window_type \| No \| None / clear window / other source-described
  value. \| none \|

| pack_quantity \| No \| Number of units per pack/bundle when known. \|
  50 \|

| minimum_order_quantity \| No \| Numeric MOQ only if confirmed. \| 1000
  \|

| is_active \| Yes \| TRUE/FALSE. \| TRUE \|

| variant_notes \| No \| Variant-specific notes or uncertainty. \|
  Dimensions as per supplier listing. \|

# 7. Field dictionary: supplier_offers.csv

| Field \| Required? \| Meaning / rules \| Example \|

| --- \| --- \| --- \| --- \|

| supplier_offer_id \| Yes \| Unique offer row ID. \| OFF-0001 \|

| variant_id \| Yes \| Canonical variant this offer relates to. \|
  VAR-BOWL-KRAFT-500 \|

| supplier_id \| Yes \| Stable supplier identifier. \| SUP-PAPPCO \|

| supplier_name \| Yes \| Supplier/company name. \| Pappco Greenware \|

| supplier_product_name \| Yes \| Original supplier wording; preserve
  verbatim. \| OneStop Kraft Paper Bowl 500 ml with PET Lid \|

| supplier_product_code \| No \| Supplier's code if provided. \| (blank)
  \|

| supplier_material \| No \| Supplier-specific exact material wording.
  \| Kraft paper; PET lid \|

| supplier_dimensions \| No \| Original dimensions string with units. \|
  115 mm diameter \|

| supplier_gsm \| No \| Source-stated GSM. \| 300 \|

| supplier_pack_quantity \| No \| Supplier pack quantity. \| 50 \|

| price_value \| No \| Numeric price only; blank if not provided. \|
  (blank) \|

| price_currency \| No \| ISO currency code. \| INR \|

| price_unit \| No \| Per piece / pack / carton etc. \| per piece \|

| moq \| No \| Supplier MOQ if confirmed. \| 1000 \|

| source_id \| Yes \| Reference to source_records.csv. \| SRC-PAPPCO-001
  \|

| verification_status \| Yes \| unverified / source_stated / verified /
  needs_review. \| source_stated \|

# 8. Field dictionary: product_category_map.csv, media.csv and source_records.csv

| File / field \| Meaning \| Example \|

| --- \| --- \| --- \|

| product_category_map.csv: product_id \| Canonical product family. \|
  PRD-BOWL-KRAFT-001 \|

| product_category_map.csv: category_id \| Additional category
  placement; must not create a duplicate product. \| CAT-TAKEAWAY \|

| product_category_map.csv: placement_type \| primary or secondary. \|
  secondary \|

| media.csv: media_id \| Unique image asset ID. \| MED-0001 \|

| media.csv: owner_type \| product or variant. \| product \|

| media.csv: owner_id \| product_id or variant_id. \| PRD-BOWL-KRAFT-001
  \|

| media.csv: media_url_or_path \| Exact asset location; no fabricated
  URLs. \| /images/kraft-bowl-front.jpg \|

| media.csv: media_role \| primary / gallery / packaging_detail /
  dimension_diagram. \| primary \|

| media.csv: source \| Where image came from. \| supplier catalogue \|

| media.csv: rights_status \| owned / licensed / permission_pending /
  unknown. \| permission_pending \|

| source_records.csv: source_id \| Unique original record ID. \|
  SRC-PAPPCO-001 \|

| source_records.csv: source_name \| Source catalogue/vendor/file. \|
  Pappco Greenware \|

| source_records.csv: source_product_name \| Original product listing
  exactly as found. \| OneStop Kraft Paper Bowl 500 ml with PET Lid \|

| source_records.csv: source_file_or_url \| Original file/page location.
  \| Pappco catalogue \|

| source_records.csv: product_id \| Mapped canonical product family ID.
  \| PRD-BOWL-KRAFT-001 \|

| source_records.csv: variant_id \| Mapped variant ID, blank if
  family-level only. \| VAR-BOWL-KRAFT-500 \|

| source_records.csv: mapping_status \| mapped / needs_review /
  excluded. \| mapped \|

| source_records.csv: mapping_notes \| Reason for merge, split or
  unresolved mapping. \| Same form and capacity; supplier-specific lid
  detail retained. \|

# 9. Example rows across the files

## products.csv --- example

product_id,product_name,slug,primary_subcategory_id,product_type,material_family,is_customisable,is_active,source_confidence

PRD-BOWL-KRAFT-001,"Kraft Paper Bowl with
Lid",kraft-paper-bowl-with-lid,SUB-BOWLS,paper_bowl,paperboard,FALSE,TRUE,source_stated

## variants.csv --- example

variant_id,product_id,variant_name,capacity_value,capacity_unit,diameter_value,diameter_unit,material,lid_included,is_active

VAR-BOWL-KRAFT-500,PRD-BOWL-KRAFT-001,"500 ml",500,ml,115,mm,"Kraft
paper",TRUE,TRUE

VAR-BOWL-KRAFT-750,PRD-BOWL-KRAFT-001,"750 ml",750,ml,115,mm,"Kraft
paper",TRUE,TRUE

## supplier_offers.csv --- example

supplier_offer_id,variant_id,supplier_id,supplier_name,supplier_product_name,supplier_material,source_id,verification_status

OFF-0001,VAR-BOWL-KRAFT-500,SUP-PAPPCO,"Pappco Greenware","OneStop Kraft
Paper Bowl 500 ml with PET Lid","Kraft paper; PET
lid",SRC-PAPPCO-001,source_stated

## source_records.csv --- example

source_id,source_name,source_product_name,product_id,variant_id,mapping_status,mapping_notes

SRC-PAPPCO-001,"Pappco Greenware","OneStop Kraft Paper Bowl 500 ml with
PET Lid",PRD-BOWL-KRAFT-001,VAR-BOWL-KRAFT-500,mapped,"Supplier source
record retained; lid detail stored in supplier offer."

Examples are illustrative. Do not copy example dimensions/materials to
other variants unless supported by their source records.

# 10. CSV authoring rules

-   Encoding: UTF-8. Delimiter: comma. Quote text fields containing
    commas, quotes or line breaks using standard CSV quoting.

-   Use one header row with the exact field names in this document. Do
    not rename columns casually.

-   Use one row per entity: one product per products.csv row; one
    variant per variants.csv row; one supplier offer per
    supplier_offers.csv row.

-   Do not place multiple sizes in one cell. Create one variants.csv row
    for each distinct size/configuration.

-   Do not place multiple suppliers in one cell. Create one
    supplier_offers.csv row per supplier and variant.

-   Use stable IDs, not row numbers. IDs must remain unchanged when
    sorting or editing files.

-   Use blank cells for unknown values. Do not write guessed values,
    'N/A' and '0' interchangeably. Use 0 only when zero is a real value.

-   Keep units explicit. Do not mix mm and inches in a numeric field;
    use the corresponding unit column.

-   Preserve source wording in source_records.csv and
    supplier_product_name. Use cleaned customer-facing wording in
    products.csv.

-   Use controlled spellings for booleans and statuses: TRUE/FALSE;
    mapped/needs_review/excluded;
    verified/source_stated/inferred/needs_review.

-   Do not use merged cells, colour-only meaning, formulas, multiple
    header rows or embedded images in CSV.

-   Keep internal notes separate from customer-facing descriptions.

-   Do not invent prices, MOQs, certifications, food-contact claims,
    dimensions, material grades, GSM, ply, flute or image rights.

# 11. Deduplication and mapping procedure

1.  Load every retained source listing into source_records.csv before
    merging anything.

2.  Normalise obvious text differences for comparison (case, whitespace,
    punctuation and common abbreviations), while preserving the original
    name.

3.  Group candidates by product form, intended function,
    construction/material and core design---not by name similarity
    alone.

4.  Create a product family when the customer would reasonably regard
    the items as the same product page.

5.  Create separate variants for capacity, dimensions, colour, print,
    lid/window/handle, ply/flute or other configuration differences when
    the core product form remains the same.

6.  Keep distinct product pages for different shapes/forms, incompatible
    lids, different materials that materially change the product, or
    different functions.

7.  When suppliers differ, map to the same canonical product/variant
    only if the specifications are compatible. Store each supplier's
    original specs separately. If values conflict, preserve both offers
    and flag review; do not overwrite one supplier with another.

8.  Assign product_id and variant_id; update source_records.csv for
    every source listing.

9.  Run validation checks and produce an exceptions file/list for
    ambiguous merges, missing required fields and conflicting
    specifications.

10. Only after human review, generate website JSON from the approved CSV
    set.

# 12. Validation checklist

☐ Every product_id and variant_id is unique in its own file.

☐ Every variants.csv product_id exists in products.csv.

☐ Every supplier_offers.csv variant_id exists in variants.csv.

☐ Every primary_subcategory_id exists and has the expected parent
category.

☐ Every source record maps to a product/variant or is explicitly marked
needs_review/excluded.

☐ No product has sizes stored as comma-separated text instead of variant
rows.

☐ No supplier-specific dimension or material value has been silently
overwritten.

☐ All dimensions/capacities include units.

☐ Image references resolve and rights_status is recorded.

☐ Unknown technical values remain blank or flagged; they are not
inferred.

☐ Report separate totals for product families, variants/SKUs, supplier
offers and unresolved source records.

# 13. JSON output shape

Generate one nested JSON object per product family (or a JSON array of
such objects). Variants are nested under the product. Supplier offers
are nested under their matching variant. This is a generated output, not
a second manually edited master.

{ "product_id": "PRD-BOWL-KRAFT-001", "product_name": "Kraft Paper Bowl
with Lid", "slug": "kraft-paper-bowl-with-lid", "category": {
"category_id": "CAT-FOOD", "subcategory_id": "SUB-BOWLS" },
"product_type": "paper_bowl", "short_description": "Kraft paper bowl
supplied with a compatible lid.", "variants": \[ { "variant_id":
"VAR-BOWL-KRAFT-500", "variant_name": "500 ml", "capacity": {"value":
500, "unit": "ml"}, "dimensions": {"diameter": 115, "unit": "mm"},
"material": "Kraft paper", "supplier_offers": \[ { "supplier_id":
"SUP-PAPPCO", "supplier_name": "Pappco Greenware",
"supplier_product_name": "OneStop Kraft Paper Bowl 500 ml with PET Lid",
"verification_status": "source_stated" } \] } \], "media": \[\],
"source_confidence": "source_stated", "is_active": true }

# 14. Agent handoff / expected output

-   Create and populate the CSV files defined in this document from all
    retained source catalogue records.

-   Do not publish or discard ambiguous records. Put them in a
    needs_review queue with the reason.

-   Return a mapping report showing source_record → product_id →
    variant_id.

-   Return a deduplication report with merges, non-merges and the
    rationale for each non-obvious decision.

-   Return counts for categories, product families, variants/SKUs,
    supplier offers, media assets and unresolved records.

-   Generate product JSON only after the CSVs pass validation. JSON must
    be reproducible from the CSVs.

End of data schema brief.
