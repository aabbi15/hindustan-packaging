#!/usr/bin/env node
// Extracts the CSV master files in data/catalogue/ from the converted source catalogue
// (data/source/catalogue.html, converted with `textutil -convert html` from Unified_Deduplicated_Packaging_Product_Catalogue.docx).
//
// Raw values (names, dimensions, GSM, packing, materials) are copied verbatim from the source tables.
// Family grouping, category placement and variant keys are hand-curated below (PRODUCTS + table handlers).
// categories.csv is maintained by hand and is not written by this script.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_HTML = path.join(ROOT, "data/source/catalogue.html");
const OUT_DIR = path.join(ROOT, "data/catalogue");
const DOC = "Unified_Deduplicated_Packaging_Product_Catalogue.docx";

// ---------------------------------------------------------------------------
// HTML parsing
// ---------------------------------------------------------------------------

const decode = (s) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const html = fs.readFileSync(SRC_HTML, "utf8");
const TABLES = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) =>
  [...m[0].matchAll(/<tr[\s\S]*?<\/tr>/g)].map((r) =>
    [...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => decode(c[1])),
  ),
);
if (TABLES.length !== 49) throw new Error(`Expected 49 tables in source, found ${TABLES.length}`);

/** Returns the data rows of table i after asserting its header row, so source drift fails loudly. */
function table(i, header, expectedRows) {
  const rows = TABLES[i];
  if (JSON.stringify(rows[0]) !== JSON.stringify(header)) {
    throw new Error(`Table #${i} header mismatch:\n  got ${JSON.stringify(rows[0])}\n  want ${JSON.stringify(header)}`);
  }
  const data = rows.slice(1);
  if (expectedRows !== undefined && data.length !== expectedRows) {
    throw new Error(`Table #${i}: expected ${expectedRows} rows, found ${data.length}`);
  }
  return data;
}

/** Section E (corrugated product types) is a paragraph list, not a table. */
function corrugatedList() {
  const start = html.indexOf("E. Non-food, e-commerce");
  const end = html.indexOf("Corrugated product specification fields to capture");
  if (start < 0 || end < 0) throw new Error("Corrugated section E not found");
  const paras = [...html.slice(start, end).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1])).filter(Boolean);
  const items = [];
  let group = null;
  for (const p of paras.slice(3)) {
    const h = p.match(/^(\d+)\.\s+(.+)$/);
    if (h) group = h[2];
    else items.push({ group, name: p });
  }
  if (items.length !== 63) throw new Error(`Expected 63 corrugated product types, found ${items.length}`);
  return items;
}

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

const SUPPLIERS = {
  NR: { id: "SUP-NR", name: "NR Packaging" },
  VANTA: { id: "SUP-VANTA", name: "Vanta EcoPack" },
  PAPPCO: { id: "SUP-PAPPCO", name: "Pappco Greenware" },
  WEB: { id: "SUP-WEB", name: "Uploaded website catalogue" },
  CLIENT: { id: "SUP-CLIENT", name: "Client addition (Hindustan Packaging)" },
};

// ---------------------------------------------------------------------------
// Product families (hand-curated)
// ---------------------------------------------------------------------------

const FOOD = "not_confirmed";
const PRODUCTS = [];
/**
 * P(id, name, primary subcategory, product_type, material_family, options)
 * options: short, long, brand, custom, secondary[], related[], notes, active, confidence, food
 */
function P(id, name, sub, type, material, o = {}) {
  PRODUCTS.push({
    product_id: id,
    product_name: name,
    slug: o.slug ?? slugify(name),
    primary_subcategory_id: sub,
    short_description: o.short ?? "",
    long_description: o.long ?? "",
    product_type: type,
    material_family: material ?? "",
    food_contact_status: o.food ?? "",
    brand_or_range: o.brand ?? "",
    is_customisable: o.custom ? "TRUE" : "FALSE",
    is_active: o.active === false ? "FALSE" : "TRUE",
    source_confidence: o.confidence ?? "source_stated",
    internal_notes: o.notes ?? "",
    related_product_ids: (o.related ?? []).join(";"),
    secondary: o.secondary ?? [],
  });
}

// --- Cups & beverage ---------------------------------------------------------
P("PRD-CUP-PAPER", "Paper Cup", "SUB-PAPER-CUPS", "paper_cup", "paper", {
  food: FOOD,
  short: "PE-coated paper cup in capacities from 30 ml to 480 ml, where the supplier does not specify single, double or ripple wall construction per size.",
  long: "NR sizes list top diameter, bottom diameter and height as printed. Also includes a pre-printed 240 ml cup and a 260 ml party glass, whose wall construction is not stated.",
  notes: "Grouping: NR cups are kept out of the single/double/ripple wall families because NR does not map wall type to capacity (source §1). Web 'Pre Printed Cup 240 ml' and Pappco '260ml Party Glass' also have no wall type and are placed here. Wall type to be confirmed per size before moving variants into a wall-type family.",
});
P("PRD-CUP-SW", "Single Wall Paper Cup", "SUB-PAPER-CUPS", "paper_cup", "paper", {
  food: FOOD, custom: true,
  short: "Single-wall paper cup in eight sizes from 4 oz (100 ml) to 20 oz (280 ml), listed in white.",
  long: "Custom print is listed as available. Product dimensions are reproduced as the supplier's three-number sequence (mm).",
  notes: "Grouping: separate family per wall type (taxonomy §5: wall type changes the product materially).",
});
P("PRD-CUP-DW", "Double Wall Paper Cup", "SUB-PAPER-CUPS", "paper_cup", "paper", {
  food: FOOD, custom: true,
  short: "Double-wall paper cup in capacities from 100 ml to 450 ml, in white, kraft, brown and black options.",
  long: "Custom print is listed as available for the Vanta range. Product dimensions are reproduced as the supplier's three-number sequence (mm).",
  notes: "Grouping: Vanta Double Wall + Pappco Prime/Universal double wall + website double wall cups. Same nominal oz with different printed capacity (e.g. Vanta 8 oz = 150 ml vs website 8 oz = 250 ml) kept as separate variants.",
});
P("PRD-CUP-RW", "Ripple Wall Paper Cup", "SUB-PAPER-CUPS", "paper_cup", "paper", {
  food: FOOD, custom: true,
  short: "Ripple-wall paper cup in capacities from 100 ml to 360 ml, in brown, black and 'Chex' finishes.",
  long: "Custom print is listed as available for the Vanta range. Product dimensions are reproduced as the supplier's three-number sequence (mm).",
  notes: "Grouping: Vanta Ripple Wall + Pappco Universal Black Ripple + website rippled cups. Vanta 4/5/6 oz are all printed as 100 ml (retained as printed).",
});
P("PRD-LID-HIPS", "HIPS Cup Lid", "SUB-CUP-LIDS", "cup_lid", "plastic (HIPS)", {
  food: FOOD,
  short: "HIPS lid for paper cups in 63 mm, 80 mm and 90 mm diameters, listed in white and black.",
  long: "Custom print is listed as not available. Cup-size fit follows the supplier's lid table.",
  notes: "Grouping: Vanta lid rows merged by diameter; the 90 mm lid is listed for 10, 11, 12, 16 and 20 oz cups. Bagasse lid entries excluded per source filtering rules (not itemised in source).",
});
P("PRD-LID-PAPERLOCK", "Paperlock Straw-Cut Cup Lid", "SUB-CUP-LIDS", "cup_lid", "", {
  food: FOOD, brand: "Paperlock",
  short: "Paperlock straw-cut cup lid in 80 mm and 90 mm diameters.",
  notes: "Material not stated in source. Cup compatibility not stated; not linked to cups.",
});
P("PRD-LID-FIBRELOCK", "Fibrelock Sipper Cup Lid", "SUB-CUP-LIDS", "cup_lid", "", {
  food: FOOD, brand: "Fibrelock",
  short: "Fibrelock sipper lid for coffee cups in 80 mm and 90 mm diameters.",
  notes: "Supplier code CN1. Material not stated in source. Cup compatibility not stated; not linked to cups. Kept separate from Paperlock (different lid design: sipper vs straw-cut).",
});
P("PRD-SLEEVE", "Coffee Cup Sleeve", "SUB-SLEEVES", "cup_sleeve", "", {
  food: FOOD,
  short: "Sleeve for hot beverage cups; dimensions, board and cup-size fit are not yet specified.",
  notes: "Client addition. 'Coffee sleeve' and 'cup sleeve' treated as one family per source. No variants until a supplier specification (flat size, GSM, insulation structure, cup fit) is provided.",
});
P("PRD-HOLDER-ALFA", "Alfa 2-Cup Holder", "SUB-CARRIERS", "cup_carrier", "", {
  brand: "Alfa",
  short: "Two-cup holder measuring 220 × 115 × 185 mm (L × W × H).",
  notes: "Grouping: NR named holder designs (Alfa, Eco, Royal) kept as separate families because the constructions differ and the source does not describe them as one design.",
});
P("PRD-HOLDER-ECO", "Eco Cup Holder", "SUB-CARRIERS", "cup_carrier", "", {
  brand: "Eco",
  short: "Cup holder in two-cup and four-cup sizes.",
});
P("PRD-HOLDER-ROYAL", "Royal Cup Holder with Insert", "SUB-CARRIERS", "cup_carrier", "", {
  brand: "Royal Packed",
  short: "Cup holder with insert for one, two or four cups, sized for 8 oz and 12 oz cups.",
});
P("PRD-CARRIER-CUP", "Single / Double Cup Carrier", "SUB-CARRIERS", "cup_carrier", "paper", {
  custom: true,
  short: "Single/double cup carrier sized for 70 mm and 80 mm cups, at 300 GSM, in white and kraft options.",
  long: "Only cup-size dimensions are given; overall carrier dimensions are not stated. Custom print is listed as available.",
  notes: "Vanta carrier-style product kept separate from the Vanta multi-cup holder (different construction per source).",
});
P("PRD-HOLDER-KRAFT", "Kraft Cup Holder", "SUB-CARRIERS", "cup_carrier", "kraft paper", {
  custom: true,
  short: "Kraft cup holder for one, two or four cups.",
  long: "Custom print is listed as available.",
});
P("PRD-HOLDER-COFFEE", "Coffee Cup Holder", "SUB-CARRIERS", "cup_carrier", "", {
  short: "Coffee cup holder in single and double formats.",
  notes: "Website listings without dimensions or construction; not merged with Vanta/NR holders because construction cannot be compared.",
});

// --- Bowls, tubs & containers -------------------------------------------------
P("PRD-BOWL-SALAD", "Paper Salad Bowl", "SUB-BOWLS", "salad_bowl", "paper", {
  food: FOOD, custom: true,
  short: "Paper salad bowl in 500 ml to 1300 ml capacities, in white and kraft options.",
  long: "Supplier dimensions differ at the same capacity and are kept as separate options. A matching PET & PP lid is listed for the 148 mm bowls.",
  notes: "Grouping: NR 'Paper Containers (Salad Bowls)' + Vanta Salad Bowls (merged by source) + website round kraft salad containers + website white salad containers. Website 'White Salad Container' shape is not stated — merged as a salad bowl by function; confirm it is round. Same capacity with different dimensions kept as separate variants.",
});
P("PRD-LID-SALAD", "Lid for Paper Salad Bowl", "SUB-BOWLS", "bowl_lid", "plastic (PET & PP)", {
  food: FOOD,
  short: "PET & PP lid listed with the 148 mm paper salad bowls (500 ml to 1000 ml).",
  notes: "Vanta lid row from the salad bowl table; linked to the three Vanta salad bowl variants (all 148 mm first dimension, same table).",
});
P("PRD-BOWL-PAPER", "Paper Bowl", "SUB-BOWLS", "paper_bowl", "paper", {
  food: FOOD, custom: true,
  short: "Paper bowl in 200 ml, 250 ml, 350 ml and 500 ml capacities, in white and kraft options.",
  long: "Custom print is listed as available. Product dimensions are reproduced as the supplier's three-number sequence (mm).",
  notes: "Vanta Paper Bowls only. Not merged with website 'White Paper Container' (different named product, its own paper lid system).",
});
P("PRD-LID-BOWL", "Lid for Paper Bowl", "SUB-BOWLS", "bowl_lid", "", {
  food: FOOD,
  short: "Lid listed with the 110 mm paper bowls; material not specified.",
  notes: "Vanta paper-bowl lid. GSM column printed as '300' — meaning not confirmed. Compatibility with the 250/350/500 ml bowls inferred from the matching 110 mm first dimension in the same supplier table; the 200 ml bowl (103 mm) is not linked.",
});
P("PRD-BOWL-ONESTOP", "Kraft Paper Bowl with PET Lid", "SUB-BOWLS", "paper_bowl", "kraft paper", {
  food: FOOD, brand: "OneStop",
  short: "Kraft paper bowl supplied with a PET lid, in capacities from 500 ml to 1300 ml.",
  notes: "Pappco OneStop range. Kept separate from Paper Salad Bowl because the lid system (PET lid included) and range differ; no dimensions to compare.",
});
P("PRD-TUB-ORIGIN", "Paper Tub with Lid", "SUB-BOWLS", "paper_tub", "paper", {
  food: FOOD, brand: "Origin",
  short: "Paper tub supplied with a lid, in kraft and white, in capacities from 100 ml to 1250 ml.",
  notes: "Grouping: Pappco Origin Kraft and Origin White tubs merged into one family (same range and form; colour is a variant). '100ml White Paper Tub with Lid' is listed without the Origin range name — included as a white variant; confirm it belongs to the Origin range.",
});
P("PRD-CONT-SNAPIT-ROUND", "Snapit Round Kraft Paper Container with PP Lid", "SUB-BOWLS", "paper_container", "kraft paper", {
  food: FOOD, brand: "Snapit",
  short: "Round kraft paper container with PP lid in 98 mm and 115 mm diameters, from 250 ml to 1000 ml.",
  notes: "Round and rectangular Snapit kept as separate families (different shape).",
});
P("PRD-CONT-SNAPIT-RECT", "Snapit Rectangular Kraft Paper Container with PP Lid", "SUB-BOWLS", "paper_container", "kraft paper", {
  food: FOOD, brand: "Snapit",
  short: "Rectangular kraft paper container with PP lid, from 500 ml to 1000 ml.",
  notes: "Website 'Kraft Rectangle Kraft Container' lists the same capacities (500/650/750/1000 ml) but no lid and no range name — not merged; confirm whether it is the same product.",
});
P("PRD-CONT-KRAFT-RECT", "Rectangular Kraft Paper Container", "SUB-BOWLS", "paper_container", "kraft paper", {
  food: FOOD,
  short: "Rectangular kraft paper container in 500 ml, 650 ml, 750 ml and 1000 ml capacities.",
  notes: "Possible match with Snapit Rectangular (same capacities) — not merged; see dedup report.",
});
P("PRD-CONT-KRAFT-SQUARE", "Square Kraft Paper Container", "SUB-BOWLS", "paper_container", "kraft paper", {
  food: FOOD,
  short: "Square kraft paper container in 500 ml to 1250 ml capacities, with matching clear plastic lids listed separately.",
});
P("PRD-LID-SQUARE-CONT", "Clear Plastic Lid for Square Kraft Container", "SUB-BOWLS", "container_lid", "plastic", {
  food: FOOD,
  short: "Clear plastic lid for the square kraft paper container, in sizes for 500 ml, 750 ml and 1000/1250 ml.",
  notes: "Plastic lid retained because it is paired to a paper container (source rule D).",
});
P("PRD-BOWL-HARVEST", "Harvest Bowl", "SUB-BOWLS", "paper_bowl", "", {
  food: FOOD, brand: "Harvest",
  short: "Harvest bowl in 480 ml and 720 ml capacities.",
  notes: "Website listing; material and shape not stated beyond the 'Paper bowls, tubs & salad containers' section.",
});
P("PRD-CONT-RIPPLE", "Rippled Paper Container with Lid", "SUB-BOWLS", "paper_container", "paper", {
  food: FOOD,
  short: "Rippled paper container supplied with a lid, in 500 ml and 750 ml.",
  notes: "Bagasse 250 ml rippled container is excluded (separate excluded source record).",
});
P("PRD-CONT-WHITE", "White Paper Container", "SUB-BOWLS", "paper_container", "paper", {
  food: FOOD,
  short: "White paper container in 250 ml, 350 ml and 500 ml, with a matching white paper lid listed separately.",
});
P("PRD-LID-WHITE-CONT", "White Paper Lid for Paper Container", "SUB-BOWLS", "container_lid", "paper", {
  food: FOOD,
  short: "White paper lid sized for the 250 ml, 350 ml and 500 ml white paper containers.",
});
P("PRD-SAUCE-CUP", "Paper Sauce Cup with PET Lid", "SUB-BOWLS", "sauce_cup", "paper", {
  food: FOOD,
  short: "50 ml white paper sauce cup supplied with a PET lid.",
});

// --- Bakery & desserts --------------------------------------------------------
P("PRD-ICECREAM-CUP", "Paper Ice Cream Cup", "SUB-BAKERY", "ice_cream_cup", "paper", {
  food: FOOD, custom: true, secondary: ["SUB-BOWLS"],
  short: "Paper ice cream cup in 100 ml, 130 ml and 180 ml, in white and kraft options.",
  long: "Custom print is listed as available.",
});
P("PRD-CAKE-BOX", "Cake Box", "SUB-BAKERY", "cake_box", "", {
  food: FOOD,
  short: "Cake box in 1 kg, half-kg and other sizes, with window, no-window and handle styles listed.",
  long: "The source does not map every size to every window/handle configuration.",
  notes: "Grouping: NR cake boxes + Pappco 1 kg / 1/2 kg + Lehvanda 8x8x4 and 10x10x4 cake boxes with handle. Handle/window are variant attributes, not separate pages. Lehvanda dimension units not stated. Pastry, macaron, muffin and bento boxes kept as separate specialty forms.",
});
P("PRD-PASTRY-BOX", "Pastry Box", "SUB-BAKERY", "pastry_box", "", {
  food: FOOD, brand: "Lehvanda",
  short: "Pastry box listed as 4 × 4 × 4 (unit not stated).",
});
P("PRD-MACARON-BOX", "Macaron Box", "SUB-BAKERY", "macaron_box", "", {
  food: FOOD, brand: "Lehvanda",
  short: "Macaron box listed as 7 × 2.25 × 2 (unit not stated).",
  notes: "Source spells 'Macron Box'; customer-facing name corrected to Macaron.",
});
P("PRD-MUFFIN-BOX", "Muffin Box with Insert", "SUB-BAKERY", "muffin_box", "", {
  food: FOOD, brand: "Lehvanda",
  short: "Muffin box with insert, listed as 9 × 6 × 3 (unit not stated).",
});
P("PRD-BENTO-CAKE-BOX", "Bento Cake Box", "SUB-BAKERY", "cake_box", "", {
  food: FOOD,
  short: "Bento cake box; dimensions not specified by the supplier.",
});

// --- Takeaway & restaurant ----------------------------------------------------
P("PRD-LUNCH-BOX", "Paper Lunch Box", "SUB-TAKEAWAY", "lunch_box", "paper", {
  food: FOOD,
  short: "Paper lunch box in capacities from 500 ml to 3000 ml, listed with and without window.",
  long: "NR sizes list top, bottom and height dimensions. The source does not map window/no-window to each size.",
  notes: "Grouping: NR Take Away Lunch Boxes + website Lunch Box Small/Medium/Large. Website lunch boxes have no dimensions, so they are not merged into NR sizes of the same capacity (700 ml). NR Lunch Box 1400/1500/2000/3000 ml dimensions are identical to NR Food Box 1400/1500/2000/3000 ml — possible duplicate listing across the two NR series; kept separate per source.",
});
P("PRD-FOOD-BOX-FOLDED", "Folded Takeaway Food Box", "SUB-TAKEAWAY", "food_box", "paper", {
  food: FOOD,
  short: "Folded takeaway food box in capacities from 750 ml to 3000 ml.",
  long: "Top, bottom and height dimensions are listed for each size.",
  notes: "NR Take Away Food Boxes; source distinguishes this taller folded box from the shallow lunch box. See Paper Lunch Box note on identical dimensions at 1400–3000 ml.",
});
P("PRD-FOOD-BOX", "Paper Food Box", "SUB-TAKEAWAY", "food_box", "paper", {
  food: FOOD, custom: true,
  short: "Paper food box in 500 ml to 1200 ml capacities, in white and kraft.",
  long: "Custom print is listed as available for the dimensioned sizes.",
  notes: "Grouping: Vanta 'Food Box – Paper Box' + Pappco Origin White Paper Food Box + Pappco KFR1 Kraft Paper Food Box, merged by product form/name ('paper food box'); Pappco forms are not described — confirm the merge. Vanta dimensions match the NR Lunch Box bottom dimensions at 500/700/1200 ml but NR gives top/bottom specs, so not merged with NR (source: 'do not assume the Vanta Food Box dimensions are the same as NR Lunch Box'). Vanta Paper Tray shares these exact dimensions but is a distinct product form.",
});
P("PRD-PAIL-ROUND", "Round-Bottom Food Pail", "SUB-TAKEAWAY", "food_pail", "", {
  food: FOOD,
  short: "Round-bottom food pail in 16 oz, 26 oz and 32 oz (450 ml to 950 ml).",
  long: "Top, bottom and height dimensions are reproduced as printed; bottom values are single numbers in the source.",
});
P("PRD-PAIL-SQUARE", "Square-Bottom Food Pail", "SUB-TAKEAWAY", "food_pail", "", {
  food: FOOD,
  short: "Square-bottom food pail in 16 oz, 26 oz and 32 oz (450 ml to 950 ml).",
});
P("PRD-BURGER-BOX", "Burger Box", "SUB-TAKEAWAY", "burger_box", "", {
  food: FOOD, custom: true, secondary: ["SUB-PIZZA"],
  short: "Burger box in multiple sizes, with window, white and kraft options.",
  long: "NR sizes are in inches and Vanta sizes in millimetres; both are kept as listed.",
  notes: "Grouping: NR Type 1/2/3/window + Vanta CB 6H/CB 6/CB 4 + website Regular/Extra Large (white, brown). Website sizes have no dimensions; not merged into NR/Vanta sizes.",
});
P("PRD-SANDWICH-TRIANGLE", "Triangle Sandwich Box", "SUB-TAKEAWAY", "sandwich_box", "", {
  food: FOOD,
  short: "Triangle sandwich box in single-slice and double-slice sizes.",
  long: "Listed with and without window; dimensions are not separated by window option.",
});
P("PRD-SANDWICH-WEDGE", "Sandwich Wedge Box", "SUB-TAKEAWAY", "sandwich_box", "kraft paper", {
  food: FOOD,
  short: "Kraft brown sandwich wedge box without window.",
  notes: "Kept separate from Triangle Sandwich Box — source index lists triangle and wedge as distinct sandwich-box formats.",
});
P("PRD-SANDWICH-BOX", "Sandwich Box", "SUB-TAKEAWAY", "sandwich_box", "", {
  food: FOOD,
  short: "Sandwich box; form and dimensions not specified by the supplier.",
  notes: "Pappco 'Sandwich Box' — form not described, so not merged into triangle or wedge families.",
});
P("PRD-MEAL-BOX-CORNSTARCH", "Cornstarch Compartment Meal Box with Lid", "SUB-TAKEAWAY", "meal_box", "cornstarch", {
  food: FOOD,
  short: "Cornstarch meal box with lid in 3, 4, 5 and 8 compartment layouts.",
  notes: "Material is cornstarch, not paperboard — retained because the source retains it. Business to confirm it fits the published range.",
});

// --- Pizza & fast food --------------------------------------------------------
P("PRD-PIZZA-BOX", "Pizza Box", "SUB-PIZZA", "pizza_box", "", {
  food: FOOD,
  short: "Pizza box in nominal sizes from 6 inch to 20 inch, with corrugated, brown and white options.",
  long: "NR sizes are corrugated with L × W × H listed in inches; other listings give the nominal inch size only.",
  notes: "Grouping: NR corrugated pizza boxes + Pappco GO Pizza Box + website brown/white pizza boxes. Same inch size is NOT merged across sources because construction cannot be confirmed to match (source rule). Garlic-bread box kept as separate family.",
});
P("PRD-GARLIC-BREAD-BOX", "Garlic Bread Box", "SUB-PIZZA", "garlic_bread_box", "", {
  food: FOOD, brand: "GO",
  short: "10 inch garlic bread box.",
});

// --- Asian & specialty --------------------------------------------------------
P("PRD-NOODLE-BOX", "Noodle Box", "SUB-ASIAN", "noodle_box", "", {
  food: FOOD,
  short: "Noodle box in 16 oz, 24 oz, 34 oz, 500 ml and 800 ml sizes, plus a dimensioned 97 × 97 mm top style.",
  notes: "Grouping: NR noodle box + website Noodle Box 16/24/34 oz + Pappco Meraki Noodle Box 500/800 ml (same form and function).",
});
P("PRD-SUSHI-TUBE", "Sushi Pop Tube", "SUB-ASIAN", "sushi_tube", "", {
  food: FOOD,
  short: "Sushi pop tube; dimensions not specified by the supplier.",
});
P("PRD-ROLL-BOX", "Roll Box", "SUB-ASIAN", "roll_box", "", {
  food: FOOD, secondary: ["SUB-TAKEAWAY"],
  short: "Roll box in Meraki and Smokin Curry designs; dimensions not specified.",
  notes: "Grouping: Pappco 'Meraki Roll Box' and 'Smokin Curry Roll Box' merged as one roll-box family by function; neither form is described — confirm they are the same construction.",
});
P("PRD-BIRYANI-BOX", "Biryani Box", "SUB-ASIAN", "biryani_box", "", {
  food: FOOD, secondary: ["SUB-TAKEAWAY"],
  short: "Biryani box measuring top 142 × 130 mm, bottom 114 × 102 mm and height 65 mm.",
});

// --- Trays & food holders -----------------------------------------------------
P("PRD-SNACK-PLATE", "Paper Snack Plate", "SUB-TRAYS", "snack_plate", "paper", {
  food: FOOD,
  short: "Paper snack plate in seven types, with top, bottom and height dimensions listed.",
  notes: "NR snack plates/trays. Type 2 and Type 3 bottom measurements look atypical but are preserved as printed. Kept separate from Paper Tray and Boat Tray (source keeps tray styles distinct).",
});
P("PRD-PAPER-TRAY", "Paper Tray", "SUB-TRAYS", "paper_tray", "paper", {
  food: FOOD,
  short: "Paper tray in 500 ml to 1200 ml capacities at 300 GSM.",
  notes: "Vanta Paper Tray shares exact dimensions with Vanta Paper Food Box but remains a distinct product form (source note).",
});
P("PRD-BOAT-TRAY", "Paper Boat Tray", "SUB-TRAYS", "boat_tray", "paper", {
  food: FOOD, secondary: ["SUB-PIZZA"],
  short: "Paper boat tray in 5, 6, 6.5 and 7 inch sizes.",
  notes: "Vanta Boat Tray + website Brown Boat Tray Large (6.5 inch).",
});
P("PRD-HOLDER-QUATTRO", "Quattro Food Holder", "SUB-TRAYS", "food_holder", "", {
  food: FOOD, brand: "Quattro",
  short: "Quattro food holder; dimensions not specified by the supplier.",
  notes: "Placed in Trays & Food Holders per source index ('Quattro/Araku holders'). Not merged with Araku (named designs, forms not described).",
});
P("PRD-HOLDER-ARAKU", "Araku Food Holder", "SUB-TRAYS", "food_holder", "", {
  food: FOOD, brand: "Araku",
  short: "Araku food holder; dimensions not specified by the supplier.",
});

// --- Bags & pouches -----------------------------------------------------------
P("PRD-BAG-ASTRO-HANDLE", "Paper Bag with Handle", "SUB-SHOPPING-BAGS", "paper_bag", "paper", {
  brand: "Astro",
  short: "Paper bag with handle in six sizes from 8.5 × 6 × 6.5 in to 13 × 10 × 11 in.",
  notes: "Pappco Astro bags with handle. Handle construction not stated.",
});
P("PRD-BAG-CARRY", "Paper Carry Bag", "SUB-SHOPPING-BAGS", "paper_bag", "paper", {
  short: "Paper carry bag in pink, blue, green, white and brown, in small, medium and large sizes.",
  notes: "Grouping: website 'Retail' (Pop Pink, Cool Blue, Sea Green) and 'Nature' (white, brown) gift/carry bag ranges merged — same form and sizes, colour/size are variants. Handle type not stated.",
});
P("PRD-BAG-FLAT-HANDLE", "Flat Handle Paper Bag", "SUB-SHOPPING-BAGS", "paper_bag", "paper", {
  secondary: ["SUB-TAKEAWAY-BAGS"],
  short: "Flat-handle paper bag in brown and white, in five sizes.",
});
P("PRD-BAG-DCUT", "D-Cut Paper Bag", "SUB-SHOPPING-BAGS", "paper_bag", "paper", {
  short: "Brown D-cut paper bag measuring 29 × 15 × 30 cm.",
});
P("PRD-BAG-NR", "Paper Bag", "SUB-SHOPPING-BAGS", "paper_bag", "paper", {
  short: "Paper bag in four sizes from 26 × 12 × 31 cm to 36 × 20 × 38 cm (L × gusset × H).",
  notes: "NR paper bags: handle and bottom construction not stated, so not merged with handled, SOS or square-bottom families. Placement in Shopping Bags to be confirmed.",
});
P("PRD-BAG-SOS", "SOS Paper Bag", "SUB-SOS-BAGS", "sos_bag", "paper", {
  brand: "Astro",
  short: "SOS paper bag without handle in sizes #4, #10 and #16.",
  notes: "Pappco Astro SOS bags; dimensions not specified. Not merged with website square-bottom bags (source lists SOS and square-bottom as distinct formats; size numbering may not correspond).",
});
P("PRD-BAG-SQUARE-BOTTOM", "Square-Bottom Paper Bag", "SUB-SOS-BAGS", "sos_bag", "paper", {
  secondary: ["SUB-TAKEAWAY-BAGS"],
  short: "Square-bottom paper bag in brown and white, in sizes No. 4 to No. 16.",
});
P("PRD-BAG-NON-HANDLE", "Non-Handle Paper Bag", "SUB-SOS-BAGS", "paper_bag", "paper", {
  short: "Paper bag without handle measuring 10.5 × 7.5 × 15 inch.",
  notes: "Website listing; bottom construction not stated.",
});
P("PRD-BAG-GREASE-RESISTANT", "Grease-Resistant Paper Bag", "SUB-TAKEAWAY-BAGS", "paper_bag", "paper", {
  food: FOOD,
  short: "Grease-resistant paper bag in three sizes.",
});
P("PRD-POUCH-FRANKIE", "Frankie Pouch", "SUB-POUCHES", "pouch", "", {
  food: FOOD,
  short: "Frankie pouch measuring 210 × 90 × 36 mm.",
});
P("PRD-POUCH-FRIES", "French Fries Pouch", "SUB-POUCHES", "pouch", "", {
  food: FOOD, secondary: ["SUB-PIZZA"],
  short: "French fries pouch with a 4 × 2.5 in top, 3 × 1.77 in bottom and 4.5 in height.",
});
P("PRD-POUCH-CUTLERY", "Cutlery Pouch", "SUB-POUCHES", "pouch", "", {
  short: "Cutlery pouch; dimensions not specified.",
});

// --- Food service essentials --------------------------------------------------
P("PRD-STRAW", "Paper Straw", "SUB-STRAWS", "paper_straw", "paper", {
  food: FOOD, custom: true,
  short: "Paper straw in 5 mm to 12 mm diameters and 140 mm to 250 mm lengths, wrapped and unwrapped.",
  long: "Custom print is listed as available for most diameters. Some sizes have more than one listed pack quantity.",
  notes: "Grouping: NR + Vanta rows were already merged by the source (same diameter; NR supplies length, Vanta supplies packing). Pappco Tera straws are 197 mm long, so not merged into the NR 200 mm sizes. Vanta lists several pack quantities per diameter without clarifying the mapping — all retained on separate offers.",
});
P("PRD-BUTTER-PAPER", "Butter Paper", "SUB-BUTTER-PAPER", "butter_paper", "paper", {
  food: FOOD, custom: true, secondary: ["SUB-WRAPPING"],
  short: "Butter paper (OGR) sheets from 6 × 8 inch to 12 × 12 inch, plain and printed.",
  long: "Listed as greaseproof paper for wrapping, lining and serving.",
  notes: "Grouping: Vanta Butter Paper/OGR + Pappco Printed Butter Paper. Printed and unprinted kept as separate variants even at the same sheet size. Vanta describes it as 'food-grade' — not verified, food_contact_status left not_confirmed.",
});
P("PRD-WRAPPING-PAPER", "White Wrapping Paper", "SUB-WRAPPING", "wrapping_paper", "paper", {
  food: FOOD,
  short: "White wrapping paper sheet, 10 × 10 inch.",
  notes: "Website listing; GSM not stated. Kept separate from Butter Paper (different named product).",
});
P("PRD-STICKER-SHEET", "Printed Sticker Sheet", "SUB-LABELS", "sticker_sheet", "paper", {
  short: "Pre-printed message stickers such as Thank You, Fragile and MRP Price, supplied on sheets of 35 or 48.",
  notes: "Website 'Paper labels & stickers'; designs are variants of one sheet-sticker family. Vinyl label stickers excluded.",
});
P("PRD-LABEL-ROLL", "Self-Adhesive Label Roll", "SUB-LABELS", "label_roll", "paper", {
  short: "Self-adhesive label roll with 2.5 × 5 cm labels, 500 per roll, in green, red and white.",
});
P("PRD-THERMAL-LABEL", "Thermal Label Roll", "SUB-LABELS", "label_roll", "paper", {
  short: "Thermal label roll, 4 × 6 in (100 × 150 mm), 250 labels per roll.",
});
P("PRD-GIFT-TAG", "Kraft Gift Tag", "SUB-LABELS", "gift_tag", "kraft paper", {
  short: "Kraft gift tag, 45 × 70 mm, with a pre-punched hole.",
});
P("PRD-SAMPLE-KIT", "Product Sample Kit", "SUB-SERVICE-ACCESSORIES", "sample_kit", "", {
  short: "Sample kits covering selected bowl, tub, container, food box, bag, straw, cup and sauce-cup ranges.",
  related: ["PRD-BOWL-ONESTOP", "PRD-BAG-ASTRO-HANDLE", "PRD-BAG-SOS", "PRD-TUB-ORIGIN", "PRD-CONT-SNAPIT-RECT", "PRD-CONT-SNAPIT-ROUND", "PRD-FOOD-BOX", "PRD-STRAW", "PRD-CUP-DW", "PRD-SAUCE-CUP"],
  notes: "Pappco sample kits kept as sample-kit listings (one variant per kit), not as sale-product variants. Source states the 11 kits passed the final filter.",
});
P("PRD-PAPER-TAPE", "Kraft Paper Tape", "SUB-SERVICE-ACCESSORIES", "paper_tape", "kraft paper", {
  secondary: ["SUB-ECOMMERCE"],
  short: "Self-adhesive brown kraft paper tape, 48 mm × 50 m.",
  notes: "BOPP plastic tapes excluded. Source spec text calls it 'Eco-Friendly' — claim not repeated in customer copy.",
});

// --- Shipping & corrugated boxes (mostly client additions; no specs) -----------
const CORR = (extra = {}) => ({ custom: true, ...extra });
P("PRD-MAILER-BOX", "Corrugated Mailer Box", "SUB-ECOMMERCE", "corrugated_box", "corrugated board", CORR({
  short: "Corrugated mailer box, including a 3-ply 4 × 4 × 1.5 in fold-lock style that assembles without glue or tape.",
  long: "Other sizes, ply and print are captured per customer specification.",
  notes: "Grouping: website '3 Ply Corrugated Mailer Box' + client 'Mailer Boxes' product type.",
}));
P("PRD-SHIPPING-BOX", "Corrugated Shipping Box", "SUB-ECOMMERCE", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-MOVING"],
  short: "Corrugated shipping box for dispatch and e-commerce fulfilment, made to the customer's dimensions and board specification.",
  notes: "Client product type 'Shipping Boxes'. Secondary placement in Moving & Storage is a navigation choice — source lists no moving-specific product type.",
}));
P("PRD-BOX-RSC", "Regular Slotted Container (RSC)", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-HEAVY-DUTY", "SUB-MOVING"],
  short: "Regular slotted container (RSC) corrugated box, made to the customer's dimensions, ply and flute.",
}));
P("PRD-BOX-HSC", "Half Slotted Container (HSC)", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  short: "Half slotted container (HSC) corrugated box, made to the customer's dimensions, ply and flute.",
}));
P("PRD-BOX-FOL", "Full Overlap Slotted Box (FOL)", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-HEAVY-DUTY"],
  short: "Full overlap slotted (FOL) corrugated box, made to the customer's dimensions, ply and flute.",
}));
P("PRD-BOX-TELESCOPE", "Telescope Box", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  short: "Telescope-style corrugated box in full telescope (FTB) and half telescope (HTB) formats.",
  notes: "Grouping: FTB and HTB are variants of one telescope (lid-and-base) style.",
}));
P("PRD-BOX-FOLDER", "Corrugated Folder Box", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  short: "Corrugated folder box in five-panel folder (FPF) and one-piece folder (OPF) formats.",
  notes: "Grouping: FPF and OPF folder styles as variants of one folder-box family.",
}));
P("PRD-BOX-SELF-LOCKING", "Self-Locking Corrugated Box", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-ECOMMERCE"],
  short: "Self-locking corrugated box, made to the customer's dimensions and board specification.",
}));
P("PRD-BOX-DIE-CUT", "Die-Cut Corrugated Box", "SUB-BOX-STYLES", "corrugated_box", "corrugated board", CORR({
  short: "Die-cut corrugated box, made to the customer's dimensions and board specification.",
}));
P("PRD-BOX-CUSTOM", "Custom Corrugated Box", "SUB-HEAVY-DUTY", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-BOX-STYLES", "SUB-ECOMMERCE"],
  short: "Custom-size corrugated box, plain or to specification, in 3, 5, 7, 9 and 11 ply constructions.",
  long: "Listed flute options: A, B, C, E, F, BC and EB. Double-wall and triple-wall constructions are also listed. Ply and flute are specifications of the box, not separate products.",
  notes: "Grouping: client 'Custom Size', 'Plain', ply (3/5/7/9/11) and flute (A/B/C/E/F/BC/EB, double wall, triple wall) product types. Ply counts become variants; flute/wall records are mapped at family level to avoid double-counting the same box (source index rule).",
}));
P("PRD-BOX-HEAVY-DUTY", "Heavy-Duty Industrial Corrugated Box", "SUB-HEAVY-DUTY", "corrugated_box", "corrugated board", CORR({
  short: "Heavy-duty corrugated box for industrial packaging, made to specification.",
  notes: "Grouping: client 'Heavy Duty Corrugated Boxes' + 'Industrial Packaging Boxes' (requirements/use cases of the same construction per source rule).",
}));
P("PRD-BOX-EXPORT", "Export Corrugated Box", "SUB-HEAVY-DUTY", "corrugated_box", "corrugated board", CORR({
  short: "Export corrugated box, made to specification.",
  notes: "Grouping: client 'Export Corrugated Boxes' (standard styles list) + 'Export Packaging Boxes' (custom list) — duplicate product type.",
}));
P("PRD-BOX-PRINTED", "Printed Corrugated Box", "SUB-PRINTED-BOXES", "corrugated_box", "corrugated board", CORR({
  secondary: ["SUB-ECOMMERCE"],
  short: "Corrugated box printed by flexographic or offset methods, with multi-colour, logo, barcode and QR code options.",
  long: "Printing method and artwork are attributes of the box; box style, ply and dimensions are specified per order.",
  notes: "Grouping: all client printed product types (flexographic, offset, multi-colour, logo, barcode, QR, 'Printed Corrugated Boxes-1') mapped at family level — printing options are attributes, not separate products (source index rule).",
}));

// --- Industrial & retail --------------------------------------------------------
P("PRD-CORR-SHEET", "Corrugated Sheet", "SUB-SHEETS-ROLLS", "corrugated_sheet", "corrugated board", CORR({
  short: "Corrugated sheet in 2, 3, 5 and 7 ply.",
}));
P("PRD-CORR-ROLL", "Single-Face Corrugated Roll", "SUB-SHEETS-ROLLS", "corrugated_roll", "corrugated board", CORR({
  short: "Single-face corrugated roll.",
}));
P("PRD-PARTITION", "Corrugated Partition & Divider", "SUB-PARTITIONS", "corrugated_partition", "corrugated board", CORR({
  short: "Corrugated partitions and dividers for separating items inside a carton.",
  notes: "Grouping: client 'Corrugated Partitions' + 'Corrugated Dividers' (same insert form).",
}));
P("PRD-BOTTLE-PARTITION", "Bottle Partition", "SUB-PARTITIONS", "corrugated_partition", "corrugated board", CORR({
  short: "Corrugated partition for bottles.",
}));
P("PRD-INSERT", "Protective Corrugated Insert", "SUB-PARTITIONS", "corrugated_insert", "corrugated board", CORR({
  short: "Corrugated protective insert.",
  notes: "Grouping: client 'Corrugated Inserts' + 'Protective Inserts' (same insert form).",
}));
P("PRD-SRP", "Shelf-Ready Packaging", "SUB-RETAIL-DISPLAY", "display_packaging", "corrugated board", CORR({
  short: "Corrugated shelf-ready packaging.",
}));
P("PRD-DISPLAY-BOX", "Retail Display Box", "SUB-RETAIL-DISPLAY", "display_packaging", "corrugated board", CORR({
  short: "Corrugated retail and promotional display box.",
  notes: "Grouping: client 'Retail Display Boxes' + 'Promotional Display Boxes' merged (same display-box form; use differs).",
}));
P("PRD-CDU", "Counter Display Unit", "SUB-RETAIL-DISPLAY", "display_packaging", "corrugated board", CORR({
  short: "Corrugated counter display unit.",
}));
P("PRD-INDUSTRY", "Industry-Specific Corrugated Box", "SUB-INDUSTRY-APPS", "corrugated_box", "corrugated board", CORR({
  short: "Corrugated packaging boxes for pharmaceutical, FMCG, textile, engineering, food & beverage, chemical, electronics, automotive, ceramic, glass and e-commerce applications.",
  long: "Industries are application tags; box style, ply, flute and print are specified per order.",
  notes: "All 11 industry product types mapped at family level (application tags, no distinct construction specified). 'Food & Beverage Packaging Boxes' is secondary/shipping corrugated — not a food-contact claim.",
}));

// --- Unclassified (inactive, needs review) --------------------------------------
const UNCL = { active: false, confidence: "needs_review" };
P("PRD-UNCL-TEA-FLASK", "Tea Flask with Pouch", "SUB-UNCLASSIFIED", "unclassified", "", {
  ...UNCL,
  short: "Tea flask with pouch in 250 ml and 500 ml; material and construction not specified.",
  notes: "Website lists it under 'Pizza & bakery boxes'. Material (paper?) and form not stated — needs a category decision (Cups & Beverage vs Takeaway) and material confirmation.",
});
P("PRD-UNCL-NIRO", "NIRO Box", "SUB-UNCLASSIFIED", "unclassified", "", {
  ...UNCL,
  short: "NIRO box in big and small sizes; form not described.",
  notes: "Pappco listing in 'Food Boxes, Takeaway Boxes, Cake Boxes & Holders'; cannot tell whether it is a food box or bakery box.",
});
P("PRD-UNCL-COOKIN-LAB", "Cookin Lab Box", "SUB-UNCLASSIFIED", "unclassified", "", {
  ...UNCL,
  short: "Cookin Lab box; form not described.",
  notes: "Pappco listing in 'Food Boxes, Takeaway Boxes, Cake Boxes & Holders'; form unknown.",
});
P("PRD-UNCL-ECO-BOX", "Eco Box with Lid", "SUB-UNCLASSIFIED", "unclassified", "", {
  ...UNCL,
  short: "Eco box with lid in large and medium sizes; form not described.",
  notes: "Pappco listing in 'Food Boxes, Takeaway Boxes, Cake Boxes & Holders'; form unknown (takeaway box vs bakery box).",
});

// ---------------------------------------------------------------------------
// Accumulators
// ---------------------------------------------------------------------------

const productById = new Map(PRODUCTS.map((p) => [p.product_id, p]));
const sources = [];
const variants = new Map();
const offers = [];
const seq = { NR: 0, VANTA: 0, PAPPCO: 0, WEB: 0, CLIENT: 0 };

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
const keyify = (s) => slugify(String(s)).toUpperCase();
const n = (s) => {
  const v = Number(String(s).trim());
  if (!Number.isFinite(v)) throw new Error(`Not a number: ${s}`);
  return v;
};
/** Normalise "x" / "X" separators between numbers to " × " (only for display labels; source strings are kept verbatim elsewhere). */
const times = (s) => s.replace(/\s*[xX×]\s*/g, " × ");

/**
 * Variant spec: { key, name, capacity:[value, unit], dims:{l,w,h,d,unit}, text, material, gsm, ply, flute,
 *                 colour, wall, lid, lidCompat:[], window, pack, notes }
 */
function upsertVariant(productId, spec) {
  if (!productById.has(productId)) throw new Error(`Unknown product ${productId}`);
  const id = `VAR-${productId.replace(/^PRD-/, "")}-${keyify(spec.key)}`;
  const row = {
    variant_id: id,
    product_id: productId,
    variant_name: spec.name,
    variant_code: "",
    capacity_value: spec.capacity ? String(spec.capacity[0]) : "",
    capacity_unit: spec.capacity ? spec.capacity[1] : "",
    length_value: spec.dims?.l !== undefined ? String(spec.dims.l) : "",
    width_value: spec.dims?.w !== undefined ? String(spec.dims.w) : "",
    height_value: spec.dims?.h !== undefined ? String(spec.dims.h) : "",
    dimension_unit: spec.dims && (spec.dims.l !== undefined || spec.dims.w !== undefined || spec.dims.h !== undefined) ? spec.dims.unit : "",
    diameter_value: spec.dims?.d !== undefined ? String(spec.dims.d) : "",
    diameter_unit: spec.dims?.d !== undefined ? spec.dims.unit : "",
    dimensions_text: spec.text ?? "",
    material: spec.material ?? "",
    gsm: spec.gsm ?? "",
    ply: spec.ply !== undefined ? String(spec.ply) : "",
    flute: spec.flute ?? "",
    colour: spec.colour ?? "",
    wall_type: spec.wall ?? "",
    lid_included: spec.lid === undefined ? "" : spec.lid ? "TRUE" : "FALSE",
    lid_compatibility: (spec.lidCompat ?? []).join(";"),
    window_type: spec.window ?? "",
    pack_quantity: spec.pack ?? "",
    minimum_order_quantity: "",
    is_active: "TRUE",
    variant_notes: spec.notes ?? "",
  };
  const existing = variants.get(id);
  if (existing) {
    for (const k of Object.keys(row)) {
      if (k === "variant_notes") continue;
      if (existing[k] !== row[k]) {
        throw new Error(`Variant merge conflict on ${id}.${k}: "${existing[k]}" vs "${row[k]}" — split into separate variants instead`);
      }
    }
    if (!existing.variant_notes && row.variant_notes) existing.variant_notes = row.variant_notes;
    return id;
  }
  variants.set(id, row);
  return id;
}

/**
 * Records one source listing. If `variant` is given, the listing creates/joins a variant and gets a supplier offer.
 * offer: { name, code, material, dims, gsm, pack } — supplier-specific values, verbatim.
 */
function record({ sup, name, file, product = "", variant = null, offer = null, status = "mapped", notes = "" }) {
  seq[sup] += 1;
  const sourceId = `SRC-${sup}-${String(seq[sup]).padStart(3, "0")}`;
  let variantId = "";
  if (variant) {
    variantId = upsertVariant(product, variant);
    if (offer !== false) {
      const o = offer ?? {};
      offers.push({
        supplier_offer_id: "",
        variant_id: variantId,
        supplier_id: SUPPLIERS[sup].id,
        supplier_name: SUPPLIERS[sup].name,
        supplier_product_name: o.name ?? name,
        supplier_product_code: o.code ?? "",
        supplier_material: o.material ?? "",
        supplier_dimensions: o.dims ?? "",
        supplier_gsm: o.gsm ?? "",
        supplier_pack_quantity: o.pack ?? "",
        price_value: "",
        price_currency: "",
        price_unit: "",
        moq: "",
        source_id: sourceId,
        verification_status: status === "needs_review" ? "needs_review" : "source_stated",
      });
    }
  } else if (product && !productById.has(product)) {
    throw new Error(`Unknown product ${product}`);
  }
  sources.push({
    source_id: sourceId,
    source_name: SUPPLIERS[sup].name,
    source_product_name: name,
    source_file_or_url: file,
    product_id: product,
    variant_id: variantId,
    mapping_status: status,
    mapping_notes: notes,
  });
  return sourceId;
}

const notStated = (s) => !s || /^not (stated|specified)/i.test(s);
const verb = (s) => (notStated(s) ? "" : s);
const rowText = (cells) => cells.join(" | ");

// ---------------------------------------------------------------------------
// Part I — NR Packaging + Vanta EcoPack specification tables
// ---------------------------------------------------------------------------

// Lid fit from the Vanta lid table (same supplier): nominal cup size → lid variant.
const VANTA_LID_BY_CUP = {};

// §2 Cup lids (processed first so cup variants can reference lid variants)
{
  const rows = table(3, ["Source", "Cup size", "Dimension", "Material / type", "Packing"], 7);
  const cupsByDia = {};
  for (const [, cup, dim] of rows) (cupsByDia[dim] ??= []).push(cup);
  for (const r of rows) {
    const [src, cup, dim, mat, pack] = r;
    if (src !== "Vanta") throw new Error(`Unexpected lid source ${src}`);
    const d = n(dim.replace(/\s*mm$/, ""));
    const fits = cupsByDia[dim];
    const vid = upsertVariant("PRD-LID-HIPS", {
      key: `${d}MM`,
      name: `${d} mm`,
      dims: { d, unit: "mm" },
      material: mat,
      colour: "White / Black",
      pack,
      notes: `Listed by the supplier for ${fits.join(", ").replace(/, ([^,]*)$/, " and $1")} cups.`,
    });
    VANTA_LID_BY_CUP[cup] = vid;
    record({
      sup: "VANTA", name: rowText(r), file: `${DOC} — §2 Cup Lids (Vanta page 9)`,
      product: "PRD-LID-HIPS",
      variant: { key: `${d}MM`, name: `${d} mm`, dims: { d, unit: "mm" }, material: mat, colour: "White / Black", pack },
      offer: { name: `Vanta HIPS cup lid for ${cup} cup`, material: mat, dims: dim, pack },
      notes: fits.length > 1 ? `Merged by diameter: ${dim} lid listed for ${fits.join(", ")} cups; each cup-size row kept as its own offer.` : "Single cup-size row for this diameter.",
    });
  }
}

// §1 Paper cups
{
  const rows = table(2, ["Source / construction", "Nominal size", "Capacity", "Dimensions (mm) — as printed", "Paper GSM", "PE coating", "Packing"], 36);
  const WALL = {
    "Vanta — Single Wall": { product: "PRD-CUP-SW", wall: "single_wall", colour: "White" },
    "Vanta — Double Wall": { product: "PRD-CUP-DW", wall: "double_wall", colour: "White / Kraft" },
    "Vanta — Ripple Wall": { product: "PRD-CUP-RW", wall: "ripple_wall", colour: "Brown / Black / Chex" },
  };
  for (const r of rows) {
    const [src, nominal, capacity, dims, gsm, pe, pack] = r;
    const cap = n(capacity.replace(/\s*ml$/, ""));
    if (src === "NR — wall type not mapped per size") {
      const [top, bottom, h] = dims.match(/[\d.]+/g).map(Number);
      record({
        sup: "NR", name: rowText(r), file: `${DOC} — §1 Paper Cups (NR page 9)`,
        product: "PRD-CUP-PAPER",
        variant: {
          key: `NR-${cap}ML`,
          name: `${cap} ml`,
          capacity: [cap, "ml"],
          dims: { h, unit: "mm" },
          text: `Top dia ${top} mm; bottom dia ${bottom} mm; H ${h} mm`,
          material: `Paper; PE coating ${pe}`,
          pack,
          notes: `Paper GSM printed as "${gsm}". Wall type not specified by the supplier for this size.`,
        },
        offer: { name: `NR paper cup ${nominal}`, material: `PE coating ${pe}`, dims: `${dims} (mm; top dia; bottom dia; height)`, gsm, pack },
        notes: "NR does not map wall type per capacity; placed in the wall-type-unspecified Paper Cup family.",
      });
      continue;
    }
    const w = WALL[src];
    if (!w) throw new Error(`Unexpected cup source ${src}`);
    const lid = VANTA_LID_BY_CUP[nominal];
    record({
      sup: "VANTA", name: rowText(r), file: `${DOC} — §1 Paper Cups (Vanta pages 6–8)`,
      product: w.product,
      variant: {
        key: `VANTA-${nominal}`,
        name: `${nominal} (${cap} ml)`,
        capacity: [cap, "ml"],
        text: `${dims} mm (as printed)`,
        gsm,
        colour: w.colour,
        wall: w.wall,
        lidCompat: lid ? [lid] : [],
        pack,
      },
      offer: { name: `${src} ${nominal}`, dims: `${dims} mm`, gsm, pack },
      notes: lid
        ? `Lid fit from Vanta lid table (cup size ${nominal}).`
        : `No Vanta lid row for cup size "${nominal}"; lid compatibility left blank.`,
    });
  }
}

// §3 Salad bowls
{
  const rows = table(4, ["Source / capacity", "Dimensions (mm)", "GSM / material", "Packing"], 8);
  const lidRow = rows.find((r) => r[0] === "Vanta lid");
  const LID_VAR = { key: "148MM", name: "148 mm", text: "148 mm (single dimension as printed)", material: lidRow[2], pack: lidRow[3] };
  const lidId = upsertVariant("PRD-LID-SALAD", LID_VAR);
  for (const r of rows) {
    const [label, dims, gsmMat, pack] = r;
    const file = `${DOC} — §3 Salad Bowls (NR page 10; Vanta page 10)`;
    if (label === "Vanta lid") {
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-LID-SALAD", variant: LID_VAR,
        offer: { name: "Vanta salad bowl lid", material: gsmMat, dims: "148 (single dimension)", pack },
        notes: "Lid row from the Vanta salad bowl table; separate accessory product linked from the Vanta bowls.",
      });
      continue;
    }
    const [, sup, capStr] = label.match(/^(NR|Vanta) (\d+) ml$/);
    const cap = n(capStr);
    if (sup === "NR") {
      const [top, bottom, h] = dims.match(/[\d.]+/g).map(Number);
      record({
        sup: "NR", name: rowText(r), file, product: "PRD-BOWL-SALAD",
        variant: {
          key: `NR-${cap}ML`, name: `${cap} ml — top ${top} / bottom ${bottom} / H ${h} mm`, capacity: [cap, "ml"],
          dims: { h, unit: "mm" }, text: `Top ${top} mm; bottom ${bottom} mm; H ${h} mm`,
        },
        offer: { name: `NR Paper Container (Salad Bowl) ${cap} ml`, dims: `${dims} mm` },
        notes: "Same nominal capacity as a Vanta bowl but different dimensions — kept as a separate variant.",
      });
    } else {
      const gsm = gsmMat.replace(/\s*GSM$/, "");
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-BOWL-SALAD",
        variant: {
          key: `VANTA-${cap}ML`, name: `${cap} ml — ${dims} mm`, capacity: [cap, "ml"],
          text: `${dims} mm (as printed)`, gsm, colour: "White / Kraft", lidCompat: [lidId], pack,
        },
        offer: { name: `Vanta Salad Bowl ${cap} ml`, dims: `${dims} mm`, gsm: gsmMat, pack },
        notes: "Same nominal capacity as an NR bowl but different dimensions — kept as a separate variant.",
      });
    }
  }
}

// §4 Paper bowls
{
  const rows = table(5, ["Source / capacity", "Dimensions (mm)", "GSM / material", "Packing"], 5);
  const lidRow = rows.find((r) => r[0] === "Vanta lid");
  const LID_VAR = {
    key: "110MM", name: "110 mm", text: "110 mm (single dimension as printed)", pack: lidRow[3],
    notes: `GSM column printed as "300" for this lid; meaning not confirmed.`,
  };
  const lidId = upsertVariant("PRD-LID-BOWL", LID_VAR);
  for (const r of rows) {
    const [label, dims, gsmMat, pack] = r;
    const file = `${DOC} — §4 Paper Bowls (Vanta page 11)`;
    if (label === "Vanta lid") {
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-LID-BOWL", variant: LID_VAR,
        offer: { name: "Vanta paper bowl lid", dims: "110 (single dimension)", gsm: gsmMat, pack },
        notes: `Mapped as an accessory product. Source anomaly: GSM column value "${gsmMat}".`,
      });
      continue;
    }
    const cap = n(label.match(/^Vanta (\d+) ml$/)[1]);
    const first = n(dims.split("×")[0]);
    record({
      sup: "VANTA", name: rowText(r), file, product: "PRD-BOWL-PAPER",
      variant: {
        key: `${cap}ML`, name: `${cap} ml`, capacity: [cap, "ml"], text: `${dims} mm (as printed)`,
        gsm: gsmMat.replace(/\s*GSM$/, ""), colour: "White / Kraft", lidCompat: first === 110 ? [lidId] : [], pack,
      },
      offer: { name: `Vanta Paper Bowl ${cap} ml`, dims: `${dims} mm`, gsm: gsmMat, pack },
      notes: first === 110
        ? "Linked to the 110 mm Vanta lid (inferred from matching first dimension in the same table)."
        : "First dimension 103 mm does not match the 110 mm lid; lid compatibility left blank.",
    });
  }
}

// §5 Ice cream cups (Vanta)
{
  const rows = table(6, ["Capacity", "Dimensions (mm)", "GSM", "Packing"], 3);
  for (const r of rows) {
    const [capacity, dims, gsm, pack] = r;
    const cap = n(capacity.replace(/\s*ml$/, ""));
    record({
      sup: "VANTA", name: `Ice Cream Cup | ${rowText(r)}`, file: `${DOC} — §5 Ice Cream Cups (Vanta page 12)`,
      product: "PRD-ICECREAM-CUP",
      variant: { key: `${cap}ML`, name: `${cap} ml`, capacity: [cap, "ml"], text: `${dims} mm (as printed)`, gsm, colour: "White / Kraft", pack },
      offer: { name: `Vanta Ice Cream Cup ${capacity}`, dims: `${dims} mm`, gsm, pack },
    });
  }
}

// §6 Food pails (NR)
{
  const rows = table(7, ["Style / capacity", "Top (mm)", "Bottom (mm)", "Height (mm)"], 6);
  for (const r of rows) {
    const [label, top, bottom, height] = r;
    const [, style, oz, ml] = label.match(/^NR (Round|Square) — (\d+ oz) \((\d+) ml\)$/);
    const product = style === "Round" ? "PRD-PAIL-ROUND" : "PRD-PAIL-SQUARE";
    const h = n(height);
    record({
      sup: "NR", name: rowText(r), file: `${DOC} — §6 Food Pails (NR pages 13–14)`, product,
      variant: {
        key: `${oz}`, name: `${oz} (${ml} ml)`, capacity: [n(ml), "ml"], dims: { h, unit: "mm" },
        text: `Top ${top} mm; bottom ${bottom.replace(/ \(single value as printed\)/, "")} mm; H ${h} mm`,
        notes: style === "Round" ? "Bottom value is a single number in the source (as printed)." : undefined,
      },
      offer: { name: `NR ${style}-bottom food pail ${oz} (${ml} ml)`, dims: `Top ${top}; bottom ${bottom}; H ${height} (mm)` },
    });
  }
}

// §7 Takeaway food boxes (NR lunch box, NR food box, Vanta paper food box)
{
  const rows = table(8, ["Source / series", "Capacity / size", "Dimensions (mm)", "GSM", "Packing", "Other variant detail"], 21);
  for (const r of rows) {
    const [series, size, dims, gsm, pack, other] = r;
    const file = `${DOC} — §7 Takeaway Food Boxes (NR pages 15–17; Vanta page 13)`;
    const ml = n(size.match(/^(\d+) ml/)[1]);
    if (series === "NR Lunch Box" || series === "NR Food Box") {
      const [tl, tw, bl, bw, h] = dims.match(/[\d.]+/g).map(Number);
      const lunch = series === "NR Lunch Box";
      record({
        sup: "NR", name: rowText(r), file,
        product: lunch ? "PRD-LUNCH-BOX" : "PRD-FOOD-BOX-FOLDED",
        variant: {
          key: `NR-${ml}ML`, name: size, capacity: [ml, "ml"], dims: { h, unit: "mm" },
          text: `Top ${tl} × ${tw} mm; bottom ${bl} × ${bw} mm; H ${h} mm`,
          window: lunch ? other : undefined,
          notes: lunch ? "Window option is not mapped to individual sizes in the source." : undefined,
        },
        offer: { name: `${series} ${size}`, dims: `${dims} (mm)` },
        notes: lunch ? "NR Take Away Lunch Box series." : "NR Take Away Food Box series (folded takeaway food box) — kept separate from lunch boxes per source.",
      });
    } else if (series === "Vanta Paper Food Box") {
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-FOOD-BOX",
        variant: { key: `VANTA-${ml}ML`, name: `${size} — ${dims} mm`, capacity: [ml, "ml"], text: `${dims} mm (as printed)`, gsm, colour: "White / Kraft", pack },
        offer: { name: `Vanta Food Box – Paper Box ${size}`, dims: `${dims} mm`, gsm, pack },
        notes: "Not merged with NR lunch boxes of similar capacity (source: do not assume dimensions are the same).",
      });
    } else throw new Error(`Unexpected takeaway series ${series}`);
  }
}

// §8 Burger boxes
{
  const rows = table(9, ["Source / variant", "Dimensions", "GSM", "Packing", "Other"], 7);
  for (const r of rows) {
    const [label, dims, gsm, pack, other] = r;
    const file = `${DOC} — §8 Burger Boxes (NR page 21; Vanta page 14)`;
    if (label.startsWith("NR")) {
      const type = label.replace(/^NR /, "");
      const window = /window/i.test(type);
      record({
        sup: "NR", name: rowText(r), file, product: "PRD-BURGER-BOX",
        variant: {
          key: `NR-${type}`, name: `${type.replace(/^with window$/, "With window")} — ${dims}`,
          text: dims, window: window ? "Window" : undefined,
        },
        offer: { name: `NR Burger Box ${type}`, dims },
      });
    } else {
      const code = label.replace(/^Vanta /, "");
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-BURGER-BOX",
        variant: { key: `VANTA-${code}`, name: `${code} — ${dims}`, text: `${dims} (as printed)`, gsm, colour: "White / Kraft", pack },
        offer: { name: `Vanta Burger Box ${code}`, code, dims, gsm, pack },
        notes: `Supplier product code ${code} retained on the offer. ${other}.`,
      });
    }
  }
}

// §9 Sandwich boxes (NR)
{
  const rows = table(10, ["Variant", "Dimensions (L × W × H)", "Source"], 2);
  for (const r of rows) {
    const [label, dims, src] = r;
    if (src !== "NR") throw new Error(`Unexpected sandwich source ${src}`);
    const [l, w, h] = dims.match(/[\d.]+/g).map(Number);
    const slice = label.startsWith("Single") ? "Single slice" : "Double slice";
    record({
      sup: "NR", name: rowText(r), file: `${DOC} — §9 Sandwich Boxes (NR page 20)`, product: "PRD-SANDWICH-TRIANGLE",
      variant: {
        key: slice, name: `${slice} — ${l} × ${w} × ${h} in`, dims: { l, w, h, unit: "in" },
        window: "With/without window", notes: "Window option not separated by size in the source.",
      },
      offer: { name: label, dims: `${dims} (L × W × H)` },
    });
  }
}

// §10 Pizza boxes (NR, corrugated)
{
  const rows = table(11, ["Nominal size", "L (in)", "W (in)", "H (in)", "Source"], 11);
  for (const r of rows) {
    const [size, l, w, h, src] = r;
    if (src !== "NR") throw new Error(`Unexpected pizza source ${src}`);
    record({
      sup: "NR", name: rowText(r), file: `${DOC} — §10 Pizza Boxes (NR page 19)`, product: "PRD-PIZZA-BOX",
      variant: {
        key: `NR-${l}IN`, name: `${size} — corrugated, H ${h} in`, dims: { l: n(l), w: n(w), h: n(h), unit: "in" },
        material: "Corrugated",
      },
      offer: { name: `NR Pizza Box ${size}`, material: "Corrugated", dims: `${l} × ${w} × ${h} in (L × W × H)` },
    });
  }
}

// §11 Paper trays (NR snack plates, Vanta paper tray, Vanta boat tray)
{
  const rows = table(12, ["Source / style", "Variant / capacity", "Dimensions (mm)", "GSM", "Packing"], 14);
  for (const r of rows) {
    const [style, v, dims, gsm, pack] = r;
    const file = `${DOC} — §11 Paper Trays (NR page 18; Vanta pages 15–16)`;
    if (style === "NR Snack Plate") {
      const [tl, tw, bl, bw, h] = dims.match(/[\d.]+/g).map(Number);
      record({
        sup: "NR", name: rowText(r), file, product: "PRD-SNACK-PLATE",
        variant: {
          key: v, name: v, dims: { h, unit: "mm" }, text: `Top ${tl} × ${tw} mm; bottom ${bl} × ${bw} mm; H ${h} mm`,
          notes: v === "Type 2" || v === "Type 3" ? "Bottom measurement preserved as printed (looks atypical)." : undefined,
        },
        offer: { name: `NR Snack Plate ${v}`, dims: `${dims} (mm)` },
        notes: v === "Type 2" || v === "Type 3" ? "Source anomaly: atypical bottom measurement preserved as printed." : "",
      });
    } else if (style === "Vanta Paper Tray") {
      const ml = n(v.replace(/\s*ml$/, ""));
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-PAPER-TRAY",
        variant: { key: `${ml}ML`, name: v, capacity: [ml, "ml"], text: `${dims} mm (as printed)`, gsm, pack },
        offer: { name: `Vanta Paper Tray ${v}`, dims: `${dims} mm`, gsm, pack },
        notes: "Same dimensions as Vanta Paper Food Box of the same capacity, but a distinct product form per source.",
      });
    } else if (style === "Vanta Boat Tray") {
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-BOAT-TRAY",
        variant: { key: `VANTA-${v}`, name: `${v} — ${dims} mm`, text: `${dims} mm (as printed)`, gsm, pack },
        offer: { name: `Vanta Boat Tray ${v}`, dims: `${dims} mm`, gsm, pack },
      });
    } else throw new Error(`Unexpected tray style ${style}`);
  }
}

// §12 Cup holders & carriers
{
  const rows = table(13, ["Source / variant", "Cup count / fit", "Dimensions", "GSM / material", "Packing"], 14);
  for (const r of rows) {
    const [label, fit, dims, gsmMat, pack] = r;
    const file = `${DOC} — §12 Cup Holders & Carriers (NR page 11; Vanta pages 17, 19)`;
    if (label.startsWith("NR")) {
      const product = label.includes("Alfa") ? "PRD-HOLDER-ALFA" : label.includes("Eco") ? "PRD-HOLDER-ECO" : "PRD-HOLDER-ROYAL";
      const [l, w, h] = dims.match(/[\d.]+/g).map(Number);
      const fitLabel = fit.replace(", ", " — ");
      record({
        sup: "NR", name: rowText(r), file, product,
        variant: { key: fit, name: `${fitLabel} (${l} × ${w} × ${h} mm)`, dims: { l, w, h, unit: "mm" } },
        offer: { name: `${label.replace(/^NR /, "")} — ${fit}`, dims },
      });
    } else if (label === "Vanta Single/Double Carrier") {
      const mm = n(fit.match(/^(\d+) mm/)[1]);
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-CARRIER-CUP",
        variant: {
          key: `${mm}MM-CUP`, name: `For ${mm} mm cups`, text: `${mm} mm cup size (overall carrier dimensions not stated)`,
          gsm: gsmMat.replace(/\s*GSM$/, ""), colour: "White / Kraft", pack,
        },
        offer: { name: `Vanta Single/Double Cup Carrier — ${fit}`, dims, gsm: gsmMat, pack },
        notes: "Source anomaly: only cup-size dimension given, not overall carrier dimensions.",
      });
    } else if (label === "Vanta Cup Holder") {
      record({
        sup: "VANTA", name: rowText(r), file, product: "PRD-HOLDER-KRAFT",
        variant: { key: fit, name: `${fit} (${dims})`, text: `${dims} (as printed)`, material: gsmMat, colour: "Kraft", pack },
        offer: { name: `Vanta Cup Holder — ${fit}`, material: gsmMat, dims, pack },
      });
    } else throw new Error(`Unexpected holder ${label}`);
  }
}

// §13 Paper straws (rows already merged NR + Vanta by the source document)
{
  const rows = table(14, ["Diameter / product size", "Length", "Custom print", "Type / wrap", "Packing (pcs.)", "Source"], 9);
  const packsByDia = {};
  for (const r of rows) (packsByDia[r[0]] ??= []).push(r[4]);
  const nrSeen = new Set();
  for (const r of rows) {
    const [dia, length, print, wrap, pack, src] = r;
    const d = n(dia.replace(/\s*mm$/, ""));
    const len = length.match(/^(\d+) mm \[NR\]$/);
    const packs = packsByDia[dia];
    const variant = {
      key: len ? `${d}X${len[1]}MM-UNWRAPPED` : `${d}MM-UNWRAPPED`,
      name: len ? `${d} × ${len[1]} mm — unwrapped` : `${d} mm — unwrapped`,
      dims: len ? { d, l: n(len[1]), unit: "mm" } : { d, unit: "mm" },
      pack: packs.length === 1 ? packs[0] : undefined,
      notes: [
        len ? "Length per NR; Vanta does not state length." : "Length not stated.",
        packs.length > 1 ? `Supplier lists pack quantities of ${packs.join(" and ")} pcs; mapping not clarified.` : "",
        print.startsWith("No") ? "Custom print not available." : "Custom print available.",
      ].filter(Boolean).join(" "),
    };
    const file = `${DOC} — §13 Paper Straws (NR page 12; Vanta page 20)`;
    if (src === "NR + Vanta" && !nrSeen.has(dia)) {
      nrSeen.add(dia);
      record({
        sup: "NR", name: `${dia} | ${length} | ${wrap} | ${src}`, file, product: "PRD-STRAW", variant,
        offer: { name: `NR paper straw ${d} × ${d} (${d} mm dia, ${len[1]} mm)`, dims: `${d} mm dia; ${len[1]} mm length` },
        notes: "NR record extracted from a row the source merged as 'NR + Vanta' (same diameter). NR names the size as diameter × diameter.",
      });
    }
    record({
      sup: "VANTA", name: rowText(r), file, product: "PRD-STRAW", variant,
      offer: { name: `Vanta Paper Straw ${dia} ${wrap.toLowerCase()}`, dims: dia, pack },
      notes: packs.length > 1
        ? `Source anomaly: Vanta lists ${packs.length} pack quantities for ${dia}; each kept as a separate offer.`
        : src === "NR + Vanta" ? "Merged with NR by the source (same diameter)." : "",
    });
  }
}

// §14 Butter paper / OGR (Vanta)
{
  const rows = table(15, ["Size", "Product dimension", "Type", "GSM", "Packing (pcs.)"], 8);
  for (const r of rows) {
    const [size, dim, type, gsm, pack] = r;
    const m = dim.match(/^([\d.]+) × ([\d.]+) inch$/);
    record({
      sup: "VANTA", name: rowText(r), file: `${DOC} — §14 Butter Paper / OGR (Vanta page 18)`, product: "PRD-BUTTER-PAPER",
      variant: m
        ? { key: `${m[1]}X${m[2]}IN`, name: `${m[1]} × ${m[2]} inch`, dims: { l: n(m[1]), w: n(m[2]), unit: "in" }, gsm, colour: "White / Generic", pack, notes: `Type listed as "${type}".` }
        : { key: "FREE-SIZE", name: "Free / custom size", gsm, colour: "White / Generic", pack, notes: `Size listed as "${dim}". Type listed as "${type}".` },
      offer: { name: `Vanta Butter Paper / OGR ${size}`, dims: dim, gsm, pack },
    });
  }
}

// §15–§20 NR single-product tables
{
  const [frankie] = table(16, ["Variant", "L (mm)", "W (mm)", "H (mm)", "Source"], 1);
  record({
    sup: "NR", name: rowText(frankie), file: `${DOC} — §15 Frankie Pouches (NR page 23)`, product: "PRD-POUCH-FRANKIE",
    variant: { key: "210X90X36MM", name: "210 × 90 × 36 mm", dims: { l: n(frankie[1]), w: n(frankie[2]), h: n(frankie[3]), unit: "mm" } },
    offer: { name: "NR Frankie pouch", dims: `${frankie[1]} × ${frankie[2]} × ${frankie[3]} mm (L × W × H)` },
  });

  const [fries] = table(17, ["Variant", "Top (in)", "Bottom (in)", "H (in)", "Source"], 1);
  record({
    sup: "NR", name: rowText(fries), file: `${DOC} — §16 French Fries Pouches (NR page 23)`, product: "PRD-POUCH-FRIES",
    variant: { key: "STANDARD", name: `Top ${fries[1]} in — H ${fries[3]} in`, dims: { h: n(fries[3]), unit: "in" }, text: `Top ${fries[1]} in; bottom ${fries[2]} in; H ${fries[3]} in` },
    offer: { name: "NR French fries pouch", dims: `Top ${fries[1]}; bottom ${fries[2]}; H ${fries[3]} (in)` },
  });

  const cakes = table(18, ["Size", "L (in)", "W (in)", "H (in)", "Styles shown", "Source"], 3);
  for (const r of cakes) {
    const [size, l, w, h, styles] = r;
    const kg = size.startsWith("1 kg") ? 1 : size.startsWith("Half kg") ? 0.5 : null;
    const label = kg === 1 ? "1 kg" : kg === 0.5 ? "Half kg" : "Other size";
    record({
      sup: "NR", name: rowText(r), file: `${DOC} — §17 Cake Boxes (NR pages 24–25)`, product: "PRD-CAKE-BOX",
      variant: {
        key: `NR-${l}X${w}X${h}IN`, name: `${label} — ${l} × ${w} × ${h} in`, capacity: kg ? [kg, "kg"] : undefined,
        dims: { l: n(l), w: n(w), h: n(h), unit: "in" }, window: "With/without window",
        notes: "Handle style shown; the source does not map each size to each window/handle configuration.",
      },
      offer: { name: `NR ${size}`, dims: `${l} × ${w} × ${h} in (L × W × H)` },
      notes: `Styles shown: ${styles}.`,
    });
  }

  const [biryani] = table(19, ["Variant", "Top (mm)", "Bottom (mm)", "Height (mm)", "Source"], 1);
  record({
    sup: "NR", name: rowText(biryani), file: `${DOC} — §18 Biryani Boxes (NR page 26)`, product: "PRD-BIRYANI-BOX",
    variant: { key: "STANDARD", name: `Top ${biryani[1]} mm — H ${biryani[3]} mm`, dims: { h: n(biryani[3]), unit: "mm" }, text: `Top ${biryani[1]} mm; bottom ${biryani[2]} mm; H ${biryani[3]} mm` },
    offer: { name: "NR Biryani box", dims: `Top ${biryani[1]}; bottom ${biryani[2]}; H ${biryani[3]} (mm)` },
  });

  const [noodle] = table(20, ["Variant", "Top (mm)", "Bottom (mm)", "Height (mm)", "Source"], 1);
  record({
    sup: "NR", name: rowText(noodle), file: `${DOC} — §19 Noodle Boxes (NR page 27)`, product: "PRD-NOODLE-BOX",
    variant: { key: "NR-97X97", name: `Top ${noodle[1]} mm — H ${noodle[3]} mm`, dims: { h: n(noodle[3]), unit: "mm" }, text: `Top ${noodle[1]} mm; bottom ${noodle[2]} mm; H ${noodle[3]} mm` },
    offer: { name: "NR Noodle box", dims: `Top ${noodle[1]}; bottom ${noodle[2]}; H ${noodle[3]} (mm)` },
  });

  const bags = table(21, ["Size", "L (cm)", "B / gusset (cm)", "H (cm)", "Source"], 4);
  for (const r of bags) {
    const [size, l, b, h] = r;
    record({
      sup: "NR", name: rowText(r), file: `${DOC} — §20 Paper Bags (NR page 28)`, product: "PRD-BAG-NR",
      variant: { key: size, name: `${size} — ${l} × ${b} × ${h} cm`, dims: { l: n(l), w: n(b), h: n(h), unit: "cm" }, notes: "Width is the bag gusset (B) as listed." },
      offer: { name: `NR Paper Bag ${size}`, dims: `L ${l} × B/gusset ${b} × H ${h} cm` },
      notes: "Handle/bottom construction not stated; kept as its own family.",
    });
  }
}

// ---------------------------------------------------------------------------
// Part II-A — Pappco Greenware listings (name-only; values extracted from names)
// ---------------------------------------------------------------------------

const PAPPCO_HEADER = ["Product / source name", "Capacity / dimensions stated", "Other dimensions / technical data"];
const pappco = (i, rows) => table(i, PAPPCO_HEADER, rows);
const PFILE = (section) => `${DOC} — Part II-A Pappco Greenware: ${section}`;
const pap = (name, section, product, variant, notes = "", extra = {}) =>
  record({ sup: "PAPPCO", name, file: PFILE(section), product, variant, offer: { name, ...extra.offer }, notes, status: extra.status });

// Paper bags
for (const [name, stated] of pappco(24, 9)) {
  const dim = name.match(/^([\d.]+x[\d.]+x[\d.]+) Inches/i);
  if (dim) {
    pap(name, "Paper Bags", "PRD-BAG-ASTRO-HANDLE",
      { key: dim[1], name: `${times(dim[1])} in`, text: `${times(dim[1])} in (as listed; axis order not stated)` },
      "", { offer: { dims: stated } });
  } else {
    const sos = name.match(/^SOS (#\d+)/)[1];
    pap(name, "Paper Bags", "PRD-BAG-SOS", { key: `SOS-${sos}`, name: `SOS ${sos}`, notes: "Dimensions not specified by the supplier." });
  }
}

// Bowls, tubs & salad containers
for (const [name] of pappco(25, 16)) {
  const ml = n(name.match(/^(\d+)ml/)[1]);
  if (name.includes("OneStop")) {
    pap(name, "Paper Bowls, Tubs & Salad Containers", "PRD-BOWL-ONESTOP",
      { key: `${ml}ML`, name: `${ml} ml`, capacity: [ml, "ml"], material: "Kraft paper; PET lid", colour: "Kraft", lid: true },
      "", { offer: { material: "Kraft paper; PET lid" } });
  } else {
    const kraft = name.includes("Kraft");
    const colour = kraft ? "Kraft" : "White";
    pap(name, "Paper Bowls, Tubs & Salad Containers", "PRD-TUB-ORIGIN",
      { key: `${ml}ML-${colour}`, name: `${ml} ml — ${colour.toLowerCase()}`, capacity: [ml, "ml"], colour, lid: true },
      name.includes("Origin") ? "Origin range; colour kept as a variant." : "Listed without the 'Origin' range name; grouped with Origin white tubs — confirm.");
  }
}

// Snapit
for (const [name] of pappco(26, 9)) {
  const ml = n(name.match(/(\d+)ml/)[1]);
  const dia = name.match(/\((\d+)mm Dia\)/);
  if (name.includes("Round")) {
    pap(name, "Snapit Paper Containers", "PRD-CONT-SNAPIT-ROUND",
      { key: `${ml}ML-${dia[1]}MM`, name: `${ml} ml — ${dia[1]} mm dia`, capacity: [ml, "ml"], dims: { d: n(dia[1]), unit: "mm" }, material: "Kraft paper; PP lid", colour: "Kraft", lid: true },
      "", { offer: { material: "Kraft paper; PP lid", dims: `${dia[1]} mm dia` } });
  } else {
    pap(name, "Snapit Paper Containers", "PRD-CONT-SNAPIT-RECT",
      { key: `${ml}ML`, name: `${ml} ml`, capacity: [ml, "ml"], material: "Kraft paper; PP lid", colour: "Kraft", lid: true },
      "", { offer: { material: "Kraft paper; PP lid" } });
  }
}

// Food boxes, takeaway boxes, cake boxes & holders
{
  const S = "Food Boxes, Takeaway Boxes, Cake Boxes & Holders";
  const NOT_SPEC = "Size not specified";
  const review = { status: "needs_review" };
  for (const [name] of pappco(27, 23)) {
    let m;
    if ((m = name.match(/^(\d+)ml Origin White Paper Food Box$/))) {
      pap(name, S, "PRD-FOOD-BOX", { key: `${m[1]}ML-WHITE-ORIGIN`, name: `${m[1]} ml — white`, capacity: [n(m[1]), "ml"], colour: "White" },
        "Pappco Origin White Paper Food Box; merged into Paper Food Box family by form/name — confirm.");
    } else if ((m = name.match(/^(\d+)ml KFR1 Kraft Paper Food Box$/))) {
      pap(name, S, "PRD-FOOD-BOX", { key: `${m[1]}ML-KRAFT-KFR1`, name: `${m[1]} ml — kraft`, capacity: [n(m[1]), "ml"], colour: "Kraft" },
        "Pappco KFR1 Kraft Paper Food Box; merged into Paper Food Box family by form/name — confirm.");
    } else if (name === "Quattro Holder") {
      pap(name, S, "PRD-HOLDER-QUATTRO", { key: "STANDARD", name: NOT_SPEC });
    } else if (name === "Araku Holder") {
      pap(name, S, "PRD-HOLDER-ARAKU", { key: "STANDARD", name: NOT_SPEC });
    } else if (name === "Sandwich Box") {
      pap(name, S, "PRD-SANDWICH-BOX", { key: "STANDARD", name: NOT_SPEC }, "Form not described; not merged with triangle or wedge sandwich boxes.");
    } else if (name === "Meraki Roll Box" || name === "Smokin Curry Roll Box") {
      const range = name.replace(/ Roll Box$/, "");
      pap(name, S, "PRD-ROLL-BOX", { key: range, name: `${range} design` }, "Grouped with the other named roll box by function; forms not described — confirm.");
    } else if (name === "1 kg Cake Box with Handle") {
      pap(name, S, "PRD-CAKE-BOX", { key: "PAPPCO-1KG-HANDLE", name: "1 kg — with handle", capacity: [1, "kg"] });
    } else if (name === "1/2 kg Cake Box") {
      pap(name, S, "PRD-CAKE-BOX", { key: "PAPPCO-HALF-KG", name: "1/2 kg", capacity: [0.5, "kg"] });
    } else if ((m = name.match(/^Lehvanda ([\d.x]+) Cake Box with Handle$/))) {
      pap(name, S, "PRD-CAKE-BOX", { key: `LEHVANDA-${m[1]}`, name: `${times(m[1])} — with handle`, text: `${times(m[1])} (unit not stated)` });
    } else if ((m = name.match(/^Lehvanda ([\d.x]+) Pastry Box$/))) {
      pap(name, S, "PRD-PASTRY-BOX", { key: m[1], name: times(m[1]), text: `${times(m[1])} (unit not stated)` });
    } else if ((m = name.match(/^Lehvanda ([\d.x]+) Macron Box$/))) {
      pap(name, S, "PRD-MACARON-BOX", { key: m[1], name: times(m[1]), text: `${times(m[1])} (unit not stated)` });
    } else if ((m = name.match(/^Lehvanda ([\d.x]+) Muffin Box With Insert$/))) {
      pap(name, S, "PRD-MUFFIN-BOX", { key: m[1], name: `${times(m[1])} — with insert`, text: `${times(m[1])} (unit not stated)` });
    } else if (name === "Bento Cake Box") {
      pap(name, S, "PRD-BENTO-CAKE-BOX", { key: "STANDARD", name: NOT_SPEC });
    } else if ((m = name.match(/^NIRO Box - (Big|Small)$/))) {
      pap(name, S, "PRD-UNCL-NIRO", { key: m[1], name: m[1] }, "Form not described; cannot place confidently (food box vs bakery box).", review);
    } else if (name === "Cookin Lab Box") {
      pap(name, S, "PRD-UNCL-COOKIN-LAB", { key: "STANDARD", name: NOT_SPEC }, "Form not described; cannot place confidently.", review);
    } else if ((m = name.match(/^Eco Box (Large|Medium) With Lid$/))) {
      pap(name, S, "PRD-UNCL-ECO-BOX", { key: m[1], name: m[1], lid: true }, "Form not described; cannot place confidently (takeaway vs bakery).", review);
    } else throw new Error(`Unmapped Pappco food-box listing: ${name}`);
  }
}

// Pizza & bakery
for (const [name] of pappco(28, 6)) {
  const inch = name.match(/^(\d+) Inch/)[1];
  if (/Garlic Bread/i.test(name)) {
    pap(name, "Pizza & Bakery Boxes", "PRD-GARLIC-BREAD-BOX", { key: `${inch}IN`, name: `${inch} inch`, text: `${inch} inch (nominal)` });
  } else {
    pap(name, "Pizza & Bakery Boxes", "PRD-PIZZA-BOX", { key: `GO-${inch}IN`, name: `${inch} inch — GO range`, text: `${inch} inch (nominal)` },
      "Construction not stated; not merged with NR corrugated box of the same inch size (source: merge only when construction matches).");
  }
}

// Noodle & specialty
for (const [name] of pappco(29, 3)) {
  if (name === "Sushi POP Tubes") {
    pap(name, "Noodle & Specialty Food Containers", "PRD-SUSHI-TUBE", { key: "STANDARD", name: "Size not specified" });
  } else {
    const ml = n(name.match(/(\d+)ml$/)[1]);
    pap(name, "Noodle & Specialty Food Containers", "PRD-NOODLE-BOX", { key: `MERAKI-${ml}ML`, name: `${ml} ml`, capacity: [ml, "ml"] }, "Pappco Meraki range; merged into Noodle Box family (same form and function).");
  }
}

// Paper cups & glasses
for (const [name] of pappco(30, 10)) {
  const ml = n(name.match(/^(\d+)ml/)[1]);
  const S = "Paper Cups & Glasses";
  if (name === "260ml Party Glass") {
    pap(name, S, "PRD-CUP-PAPER", { key: `PARTY-GLASS-${ml}ML`, name: `${ml} ml — party glass`, capacity: [ml, "ml"], notes: "Listed as 'Party Glass'; wall construction and form not described." },
      "Wall type not stated; placed in the wall-type-unspecified Paper Cup family.");
  } else if (name.includes("Ripple")) {
    pap(name, S, "PRD-CUP-RW", { key: `${ml}ML-BLACK`, name: `${ml} ml — black`, capacity: [ml, "ml"], colour: "Black", wall: "ripple_wall" },
      ml === 250 ? "Same capacity and colour as website 'Black Rippled Paper Cups 250 ml', no conflicting specs — same variant, separate offers." : "");
  } else if (name.includes("Kraft")) {
    pap(name, S, "PRD-CUP-DW", { key: `${ml}ML-KRAFT`, name: `${ml} ml — kraft`, capacity: [ml, "ml"], colour: "Kraft", wall: "double_wall" },
      "Prime range (kraft). Possible duplicate of 'Double Wall Cup - Prime' at the same capacity — kept as separate variant because colour is stated here only.");
  } else {
    pap(name, S, "PRD-CUP-DW", { key: `${ml}ML`, name: `${ml} ml`, capacity: [ml, "ml"], wall: "double_wall" },
      ml === 450 ? "Prime range." : "Pappco Universal and Prime ranges list this capacity with no colour or specs — same variant, separate offers.");
  }
}

// Cup lids
for (const [name, stated] of pappco(31, 4)) {
  const mm = n(name.match(/^(\d+)mm/)[1]);
  const fibre = name.includes("Fibrelock");
  pap(name, "Paper Cup Lids", fibre ? "PRD-LID-FIBRELOCK" : "PRD-LID-PAPERLOCK",
    { key: `${mm}MM`, name: `${mm} mm`, dims: { d: mm, unit: "mm" } }, "",
    { offer: { dims: stated, code: fibre ? "CN1" : "" } });
}

// Straws (Tera)
for (const [name, stated] of pappco(32, 8)) {
  const [, d, l] = name.match(/^(\d+)x(\d+)mm/i);
  const wrapped = /Wrapped/.test(name);
  const extra = /Bubble Tea/.test(name) ? "bubble tea" : /Black Short/.test(name) ? "black, short" : /Long Island/.test(name) ? "Long Island" : "";
  const suffix = [wrapped ? "wrapped" : "", extra].filter(Boolean).join(", ");
  pap(name, "Paper Straws", "PRD-STRAW",
    {
      key: `${d}X${l}MM${wrapped ? "-WRAPPED" : ""}${extra ? `-${extra}` : ""}`,
      name: `${d} × ${l} mm${suffix ? ` — ${suffix}` : ""}`,
      dims: { d: n(d), l: n(l), unit: "mm" },
      colour: /Black/.test(name) ? "Black" : undefined,
      notes: wrapped ? undefined : "Wrap not stated.",
    },
    "Pappco Tera straw; 197 mm length differs from NR 200 mm, so not merged.", { offer: { dims: stated } });
}

// Printed butter paper
for (const [name, stated] of pappco(33, 4)) {
  const [, l, w] = name.match(/^(\d+)x(\d+) Inch/);
  pap(name, "Printed Butter Paper", "PRD-BUTTER-PAPER",
    { key: `${l}X${w}IN-PRINTED`, name: `${l} × ${w} inch — printed`, dims: { l: n(l), w: n(w), unit: "in" } },
    "Printed variant kept separate from Vanta unprinted sheets of the same size.", { offer: { dims: stated } });
}

// Sauce cup
for (const [name] of pappco(34, 1)) {
  pap(name, "Paper Sauce Cups", "PRD-SAUCE-CUP",
    { key: "50ML", name: "50 ml", capacity: [50, "ml"], material: "Paper; PET lid", colour: "White", lid: true }, "", { offer: { material: "Paper; PET lid" } });
}

// Cornstarch meal boxes
for (const [name] of pappco(35, 4)) {
  const c = name.match(/^(\d+) Compartment/)[1];
  pap(name, "Cornstarch Meal Boxes", "PRD-MEAL-BOX-CORNSTARCH",
    { key: `${c}-COMPARTMENT`, name: `${c} compartments`, material: "Cornstarch", lid: true },
    "Non-paper material retained as in source.", { offer: { material: "Cornstarch" } });
}

// Sample kits
for (const [num, name] of table(36, ["#", "Sample kit listing", "Contents / size details"], 11)) {
  const kit = name.replace(/^Sample Kit - /, "");
  pap(name, "Sample kits", "PRD-SAMPLE-KIT", { key: `KIT-${num}`, name: kit, notes: "Contents represented by the named product range; individual dimensions not specified." },
    "Sample-kit listing kept as its own variant; not merged into sale products.");
}

// ---------------------------------------------------------------------------
// Part II-B — Uploaded website catalogue
// ---------------------------------------------------------------------------

const WEB_HEADER = ["Product name", "Capacity / dimensions / source spec", "Packing options", "Source record ID"];
const web = (i, rows) => table(i, WEB_HEADER, rows);
const WFILE = (section, rid) => `Uploaded website catalogue (${DOC} Part II-B: ${section}) — record ${rid}`;
const w = (row, section, product, variant, notes = "", status) => {
  const [name, spec, pack, rid] = row;
  return record({
    sup: "WEB", name, file: WFILE(section, rid), product, variant,
    offer: { name, dims: verb(spec), pack },
    notes, status,
  });
};
const packOpts = (s) => s.replace(/,\s*/g, "; ").toLowerCase();

// Gift/carry paper bags
for (const r of web(37, 9)) {
  const [name, , pack] = r;
  let m, colour, label, dims;
  if ((m = name.match(/^(White|Brown) Nature (Large|Medium|Small) \w+ Paper Bag ([\d.x]+) cm$/))) {
    [, colour, label, dims] = m;
    label = `${colour}, ${label.toLowerCase()}`;
  } else if ((m = name.match(/Retail (.+?) Paper Bag ([\d.x]+) cm$/))) {
    [, colour, dims] = m;
    label = colour;
  } else throw new Error(`Unmapped web carry bag ${name}`);
  w(r, "Paper bags (gift/carry paper variants)", "PRD-BAG-CARRY",
    { key: `${colour}-${dims}`, name: `${label} — ${times(dims)} cm`, colour, text: `${times(dims)} cm (as listed; axis order not stated)`, pack },
    name.includes("Nature") ? "Nature range; merged with Retail range bags into Paper Carry Bag family." : "Retail range; merged with Nature range bags into Paper Carry Bag family.");
}

// Cup holders, wrapping paper & accessories
for (const r of web(38, 4)) {
  const [name, , pack] = r;
  if (name === "White Wrapping Paper 10x10 Inch") {
    w(r, "Cup holders, wrapping paper & accessories", "PRD-WRAPPING-PAPER", { key: "10X10IN", name: "10 × 10 inch", dims: { l: 10, w: 10, unit: "in" }, colour: "White", pack });
  } else if (name === "Double Coffee Cup Holder" || name === "Single Coffee Cup Holder") {
    const dbl = name.startsWith("Double");
    w(r, "Cup holders, wrapping paper & accessories", "PRD-HOLDER-COFFEE", { key: dbl ? "DOUBLE" : "SINGLE", name: dbl ? "Double (2 cups)" : "Single (1 cup)", pack },
      "No dimensions or construction; not merged with NR/Vanta holders.");
  } else if (name === "Cutlery Pouch") {
    w(r, "Cup holders, wrapping paper & accessories", "PRD-POUCH-CUTLERY", { key: "STANDARD", name: "Size not specified", pack });
  } else throw new Error(`Unmapped web accessory ${name}`);
}

// Pizza & bakery boxes (+ tea flask)
for (const r of web(39, 8)) {
  const [name, , pack] = r;
  let m;
  if ((m = name.match(/^(Brown|White) Pizza Box (\d+) Inch$/))) {
    w(r, "Pizza & bakery boxes", "PRD-PIZZA-BOX", { key: `WEB-${m[2]}IN-${m[1]}`, name: `${m[2]} inch — ${m[1].toLowerCase()}`, colour: m[1], text: `${m[2]} inch (nominal)`, pack },
      "Construction not stated; not merged with NR corrugated or Pappco GO box of the same inch size.");
  } else if ((m = name.match(/^Tea Flask With Pouch (\d+) ml$/))) {
    w(r, "Pizza & bakery boxes", "PRD-UNCL-TEA-FLASK", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], pack },
      "Listed under pizza & bakery boxes but is a beverage flask with pouch; material and form not stated — needs category decision.", "needs_review");
  } else throw new Error(`Unmapped web pizza listing ${name}`);
}

// Paper bags
for (const r of web(40, 25)) {
  const [name, , pack] = r;
  const S = "Paper bags";
  let m;
  if ((m = name.match(/^(Brown|White) Flat Handle Paper Bag ([\d.x]+) cm$/))) {
    w(r, S, "PRD-BAG-FLAT-HANDLE", { key: `${m[1]}-${m[2]}`, name: `${m[1]} — ${times(m[2])} cm`, colour: m[1], text: `${times(m[2])} cm (as listed; axis order not stated)`, pack });
  } else if ((m = name.match(/^(Brown|White) Square Bottom Bag (\w+) \w+ ([\d.x ]+) cm$/))) {
    const d = m[3].replace(/\s+/g, "");
    w(r, S, "PRD-BAG-SQUARE-BOTTOM", { key: `${m[1]}-${m[2]}`, name: `No. ${m[2]} — ${m[1].toLowerCase()}, ${times(d)} cm`, colour: m[1], text: `${times(d)} cm (as listed; axis order not stated)`, pack },
      "Size code from listing name retained in variant label.");
  } else if ((m = name.match(/^Grease Resistant (?:(\d+|Small) )?Paper Bag ([\d.x ]+) cm$/))) {
    const d = m[2].replace(/\s+/g, "");
    const label = m[1] ? (m[1] === "Small" ? "Small" : `No. ${m[1]}`) : "";
    w(r, S, "PRD-BAG-GREASE-RESISTANT", { key: d, name: `${label ? `${label} — ` : ""}${times(d)} cm`, text: `${times(d)} cm (as listed; axis order not stated)`, pack });
  } else if ((m = name.match(/^Brown D Cut Bag ([\d.x ]+) cm$/))) {
    const d = m[1].replace(/\s+/g, "");
    w(r, S, "PRD-BAG-DCUT", { key: d, name: `${times(d)} cm`, colour: "Brown", text: `${times(d)} cm (as listed; axis order not stated)`, pack });
  } else if ((m = name.match(/^Non Handle Bag ([\d.x ]+) Inch$/))) {
    const d = m[1].replace(/\s+/g, "");
    w(r, S, "PRD-BAG-NON-HANDLE", { key: d, name: `${times(d)} inch`, text: `${times(d)} in (as listed; axis order not stated)`, pack });
  } else throw new Error(`Unmapped web bag ${name}`);
}

// Takeaway, lunch & food boxes / trays
for (const r of web(41, 12)) {
  const [name, , pack] = r;
  const S = "Takeaway, lunch & food boxes / trays";
  let m;
  if ((m = name.match(/^(White|Brown) Burger Box (Regular|Extra Large)$/))) {
    w(r, S, "PRD-BURGER-BOX", { key: `WEB-${m[2]}-${m[1]}`, name: `${m[2]} — ${m[1].toLowerCase()}`, colour: m[1], pack }, "No dimensions; not merged with NR/Vanta sizes.");
  } else if (name === "Kraft Brown Sandwich Wedge Box Without Window") {
    w(r, S, "PRD-SANDWICH-WEDGE", { key: "KRAFT-NO-WINDOW", name: "Kraft brown — without window", colour: "Kraft brown", window: "None", pack });
  } else if ((m = name.match(/^Lunch Box (Small|Medium) (\d+) ml$/)) || (m = name.match(/^White Lunch Box (Large) White (\d+) ml$/))) {
    const white = name.startsWith("White");
    w(r, S, "PRD-LUNCH-BOX", { key: `WEB-${m[2]}ML`, name: `${m[2]} ml — ${m[1].toLowerCase()}${white ? ", white" : ""}`, capacity: [n(m[2]), "ml"], colour: white ? "White" : undefined, pack },
      "No dimensions; not merged with NR lunch box sizes.");
  } else if (name === "Brown Boat Tray Large (6.5 Inch)") {
    w(r, S, "PRD-BOAT-TRAY", { key: "WEB-LARGE-6.5IN", name: "Large (6.5 inch) — brown", colour: "Brown", text: "6.5 inch (nominal)", pack });
  } else if ((m = name.match(/^Noodle Box (\d+) oz$/))) {
    w(r, S, "PRD-NOODLE-BOX", { key: `WEB-${m[1]}OZ`, name: `${m[1]} oz`, capacity: [n(m[1]), "oz"], pack });
  } else throw new Error(`Unmapped web takeaway listing ${name}`);
}

// Paper cups & glasses
for (const r of web(42, 11)) {
  const [name, , pack] = r;
  const S = "Paper cups & glasses";
  let m;
  if (name === "Pre Printed Cup 240 ml") {
    w(r, S, "PRD-CUP-PAPER", { key: "PRE-PRINTED-240ML", name: "240 ml — pre-printed", capacity: [240, "ml"], pack, notes: "Wall construction not stated." },
      "Wall type not stated; placed in the wall-type-unspecified Paper Cup family.");
  } else if ((m = name.match(/^(Black|Brown|White) (Double Wall|Rippled) (?:Paper )?Cups (\d+) ml(?: \((\d+) ?oz\))?$/))) {
    const [, colour, kind, ml, oz] = m;
    const ripple = kind === "Rippled";
    const sameAsPappco = ripple && colour === "Black" && ml === "250";
    w(r, S, ripple ? "PRD-CUP-RW" : "PRD-CUP-DW",
      sameAsPappco
        ? { key: `${ml}ML-BLACK`, name: `${ml} ml — black`, capacity: [n(ml), "ml"], colour: "Black", wall: "ripple_wall" }
        : {
          key: `${ml}ML-${colour}`, name: `${ml} ml${oz ? ` (${oz} oz)` : ""} — ${colour.toLowerCase()}`, capacity: [n(ml), "ml"], colour,
          wall: ripple ? "ripple_wall" : "double_wall", pack,
        },
      sameAsPappco
        ? "Same capacity and colour as Pappco '250ml Universal Black Ripple Wall Paper Cup', no conflicting specs — same variant, separate offers."
        : "No dimensions; not merged with Vanta sizes (Vanta's printed capacities differ for the same oz).");
  } else throw new Error(`Unmapped web cup ${name}`);
}

// Paper bowls, tubs & salad containers
const WEB_LID = {};
for (const r of web(44, 5)) {
  const [name, spec, pack] = r;
  const S = "Cup/container lids and related accessories";
  let m;
  if ((m = name.match(/^Kraft Square Kraft Container Clear Plastic Lid ([\d/]+) ml$/))) {
    w(r, S, "PRD-LID-SQUARE-CONT", { key: `${m[1].replace("/", "-")}ML`, name: `For ${m[1].replace("/", " / ")} ml containers`, material: "Clear plastic", pack },
      "Plastic lid paired to a paper container (retained per source rule D).");
    for (const ml of m[1].split("/")) WEB_LID[`square-${ml}`] = sources.at(-1).variant_id;
  } else if (name === "White Paper Lid 250/350/500 ml") {
    w(r, S, "PRD-LID-WHITE-CONT", { key: "250-350-500ML", name: "For 250 / 350 / 500 ml containers", material: "Paper", colour: "White", pack });
    for (const ml of ["250", "350", "500"]) WEB_LID[`white-${ml}`] = sources.at(-1).variant_id;
  } else if (name === "Premium Kraft Gift Tags") {
    const [, l, wd] = spec.match(/^(\d+) x (\d+) mm, Pre-Punched Hole$/);
    w(r, S, "PRD-GIFT-TAG", {
      key: `${l}X${wd}MM`, name: `${l} × ${wd} mm — pre-punched`, dims: { l: n(l), w: n(wd), unit: "mm" }, material: "Kraft paper", pack: packOpts(pack),
      notes: "Pre-punched hole.",
    });
  } else throw new Error(`Unmapped web lid/accessory ${name}`);
}
for (const r of web(43, 21)) {
  const [name, , pack] = r;
  const S = "Paper bowls, tubs & salad containers";
  let m;
  if ((m = name.match(/^Kraft Rectangle Kraft Container (\d+) ml$/))) {
    w(r, S, "PRD-CONT-KRAFT-RECT", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], colour: "Kraft", pack },
      "Same capacities as Pappco Snapit Rectangular, but no lid or range stated — not merged.");
  } else if ((m = name.match(/^Kraft Square Kraft Container (\d+) ml$/))) {
    w(r, S, "PRD-CONT-KRAFT-SQUARE", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], colour: "Kraft", lidCompat: [WEB_LID[`square-${m[1]}`]], pack },
      "Matching clear plastic lid linked by capacity stated in the lid listing name.");
  } else if ((m = name.match(/^(Kraft|Brown Kraft) Round (?:Kraft )?Salad Container (\d+) ml$/))) {
    w(r, S, "PRD-BOWL-SALAD", { key: `WEB-${m[2]}ML-${m[1]}`, name: `${m[2]} ml — ${m[1].toLowerCase()}, round`, capacity: [n(m[2]), "ml"], colour: m[1], pack },
      "Round kraft salad container merged into Paper Salad Bowl family (same form/function); no dimensions, so its own variant.");
  } else if ((m = name.match(/^White Salad Container (\d+) ml$/))) {
    w(r, S, "PRD-BOWL-SALAD", { key: `WEB-${m[1]}ML-WHITE`, name: `${m[1]} ml — white`, capacity: [n(m[1]), "ml"], colour: "White", pack },
      "Shape not stated; merged into Paper Salad Bowl family by function — confirm it is round.");
  } else if ((m = name.match(/^Harvest Bowl (\d+) ml$/))) {
    w(r, S, "PRD-BOWL-HARVEST", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], pack });
  } else if ((m = name.match(/^White Paper Container (\d+) ml$/))) {
    w(r, S, "PRD-CONT-WHITE", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], colour: "White", lidCompat: [WEB_LID[`white-${m[1]}`]], pack },
      "Matching white paper lid linked by capacity stated in the lid listing name. Not merged with Vanta Paper Bowl (different named product and lid).");
  } else if ((m = name.match(/^Paper Rippled Container (\d+) ml with Lid$/))) {
    w(r, S, "PRD-CONT-RIPPLE", { key: `${m[1]}ML`, name: `${m[1]} ml`, capacity: [n(m[1]), "ml"], wall: "ripple_wall", lid: true, pack });
  } else throw new Error(`Unmapped web bowl ${name}`);
}

// Labels & stickers
for (const r of web(45, 14)) {
  const [name, spec, pack] = r;
  const S = "Labels & stickers";
  let m;
  if ((m = spec.match(/^(\d+) Stickers per Sheet, ([\d.]+) x ([\d.]+) cm$/))) {
    const design = name.replace(/ Stickers$/, "");
    w(r, S, "PRD-STICKER-SHEET", {
      key: design, name: design, dims: { l: n(m[2]), w: n(m[3]), unit: "cm" }, pack: packOpts(pack),
      notes: `${m[1]} stickers per sheet; sheet size ${m[2]} × ${m[3]} cm.`,
    });
  } else if ((m = spec.match(/^([\d.]+) in \/ ([\d.]+) cm Round, (\d+) per Sheet$/))) {
    const design = name.replace(/ Stickers$/, "");
    w(r, S, "PRD-STICKER-SHEET", {
      key: design, name: `${design} — ${m[1]} in round`, dims: { d: n(m[2]), unit: "cm" }, pack: packOpts(pack),
      notes: `${m[1]} in (${m[2]} cm) round stickers; ${m[3]} per sheet.`,
    });
  } else if ((m = name.match(/^Self-Adhesive Label Roll (\w+)$/))) {
    const [, l, wd, per] = spec.match(/^([\d.]+) x ([\d.]+) cm, (\d+) Labels per Roll$/);
    w(r, S, "PRD-LABEL-ROLL", { key: m[1], name: `${m[1]} — ${l} × ${wd} cm`, dims: { l: n(l), w: n(wd), unit: "cm" }, colour: m[1], pack: packOpts(pack), notes: `${per} labels per roll.` });
  } else if (name === "Thermal Label Roll 4 x 6 in") {
    const [, l, wd, per] = spec.match(/^(\d+) x (\d+) mm, (\d+) Labels per Roll$/);
    w(r, S, "PRD-THERMAL-LABEL", { key: "4X6IN", name: `4 × 6 in (${l} × ${wd} mm)`, dims: { l: n(l), w: n(wd), unit: "mm" }, pack: packOpts(pack), notes: `${per} labels per roll.` });
  } else throw new Error(`Unmapped web label ${name}`);
}

// Shipping supplies
for (const r of web(46, 2)) {
  const [name, spec, pack] = r;
  const S = "Shipping supplies";
  if (name === "Brown Kraft Paper Tape 48 mm x 50 m") {
    w(r, S, "PRD-PAPER-TAPE", { key: "48MM-50M", name: "48 mm × 50 m", text: "48 mm width × 50 m length", material: "Kraft paper, self-adhesive", colour: "Brown", pack: packOpts(pack) });
  } else if (name === "3 Ply Corrugated Mailer Box 4 x 4 x 1.5 in") {
    w(r, S, "PRD-MAILER-BOX", {
      key: "3PLY-4X4X1.5IN", name: "4 × 4 × 1.5 in — 3-ply", text: "4 × 4 × 1.5 in (as listed; axis order not stated)", ply: 3, pack: packOpts(pack),
      notes: `${spec} (as listed).`,
    });
  } else throw new Error(`Unmapped web shipping listing ${name}`);
}

// Excluded / held website items
{
  const rows = table(47, ["Product", "Treatment"], 40);
  for (const [name, treatment] of rows) {
    const held = /^Held/.test(treatment);
    record({
      sup: "WEB", name, file: `Uploaded website catalogue (${DOC} Part II-B: items excluded or held)`,
      status: held ? "needs_review" : "excluded",
      notes: treatment,
    });
  }
}

// ---------------------------------------------------------------------------
// Part II-C / E — Client additions
// ---------------------------------------------------------------------------

{
  const [[name, known, , , status]] = table(48, ["Unified product name", "Known variants", "Dimensions", "Material / technical specification", "Source status"], 1);
  record({
    sup: "CLIENT", name, file: `${DOC} — Part II-C Additional requested product family`, product: "PRD-SLEEVE",
    notes: `${known}. ${status}. Family-level only; no variants.`,
  });
}

{
  const FAMILY = {
    "Regular Slotted Containers (RSC)": ["PRD-BOX-RSC"],
    "Half Slotted Containers (HSC)": ["PRD-BOX-HSC"],
    "Full Overlap Slotted Boxes (FOL)": ["PRD-BOX-FOL"],
    "Full Telescope Boxes (FTB)": ["PRD-BOX-TELESCOPE", { key: "FTB", name: "Full telescope (FTB)" }],
    "Half Telescope Boxes (HTB)": ["PRD-BOX-TELESCOPE", { key: "HTB", name: "Half telescope (HTB)" }],
    "Five Panel Folder Boxes (FPF)": ["PRD-BOX-FOLDER", { key: "FPF", name: "Five-panel folder (FPF)" }],
    "One Piece Folder Boxes (OPF)": ["PRD-BOX-FOLDER", { key: "OPF", name: "One-piece folder (OPF)" }],
    "Self-Locking Corrugated Boxes": ["PRD-BOX-SELF-LOCKING"],
    "Die-Cut Corrugated Boxes": ["PRD-BOX-DIE-CUT"],
    "Mailer Boxes": ["PRD-MAILER-BOX"],
    "Shipping Boxes": ["PRD-SHIPPING-BOX"],
    "Export Corrugated Boxes": ["PRD-BOX-EXPORT"],
    "Custom Size Corrugated Boxes": ["PRD-BOX-CUSTOM"],
    "Heavy Duty Corrugated Boxes": ["PRD-BOX-HEAVY-DUTY"],
    "Plain Corrugated Boxes": ["PRD-BOX-CUSTOM"],
    "Printed Corrugated Boxes-1": ["PRD-BOX-PRINTED"],
    "Export Packaging Boxes": ["PRD-BOX-EXPORT"],
    "Industrial Packaging Boxes": ["PRD-BOX-HEAVY-DUTY"],
    "Single Face Corrugated Rolls": ["PRD-CORR-ROLL"],
    "Corrugated Partitions": ["PRD-PARTITION"],
    "Corrugated Dividers": ["PRD-PARTITION"],
    "Corrugated Inserts": ["PRD-INSERT"],
    "Bottle Partitions": ["PRD-BOTTLE-PARTITION"],
    "Protective Inserts": ["PRD-INSERT"],
    "Shelf Ready Packaging": ["PRD-SRP"],
    "Retail Display Boxes": ["PRD-DISPLAY-BOX"],
    "Counter Display Units": ["PRD-CDU"],
    "Promotional Display Boxes": ["PRD-DISPLAY-BOX"],
  };
  const seen = new Map();
  for (const { group, name } of corrugatedList()) {
    let product, variant = null, notes;
    let m;
    if ((m = name.match(/^(\d+) Ply Corrugated Boxes$/))) {
      product = "PRD-BOX-CUSTOM";
      variant = { key: `${m[1]}PLY`, name: `${m[1]}-ply`, ply: n(m[1]) };
      notes = "Ply count listed as an offered construction; modelled as a variant of Custom Corrugated Box (not a separate product).";
    } else if ((m = name.match(/^(\d+) Ply Corrugated Sheets$/))) {
      product = "PRD-CORR-SHEET";
      variant = { key: `${m[1]}PLY`, name: `${m[1]}-ply`, ply: n(m[1]) };
      notes = "Sheet ply listed as an offered construction; modelled as a variant.";
    } else if (/Flute Corrugated Boxes$|^(Double|Triple) Wall Corrugated Boxes$/.test(name)) {
      product = "PRD-BOX-CUSTOM";
      notes = "Flute/wall construction is a box specification; mapped at family level to avoid double-counting the same box (source index rule).";
    } else if (group === "Printed corrugated boxes") {
      product = "PRD-BOX-PRINTED";
      notes = "Printing method/artwork option is an attribute of the box; mapped at family level.";
    } else if (group === "Industry-specific packaging") {
      product = "PRD-INDUSTRY";
      notes = "Industry application tag; no distinct construction specified — mapped at family level.";
    } else if (FAMILY[name]) {
      [product, variant] = FAMILY[name];
      variant ??= null;
    } else throw new Error(`Unmapped corrugated product type: ${name}`);
    const prior = seen.get(product);
    notes ??= prior && !variant ? `Merged with '${prior}' (same underlying product per source rule: requirements/use cases are not separate products).` : "";
    if (!seen.has(product)) seen.set(product, name);
    record({
      sup: "CLIENT", name, file: `${DOC} — Part II-E Corrugated packaging: ${group}`, product, variant,
      offer: variant ? { name } : null, notes,
    });
  }
}

// ---------------------------------------------------------------------------
// Write CSVs
// ---------------------------------------------------------------------------

offers.forEach((o, i) => (o.supplier_offer_id = `OFF-${String(i + 1).padStart(4, "0")}`));

const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function writeCsv(file, header, rows) {
  const lines = [header.join(","), ...rows.map((r) => header.map((h) => csvCell(r[h])).join(","))];
  fs.writeFileSync(path.join(OUT_DIR, file), `${lines.join("\n")}\n`, "utf8");
}

const PRODUCT_HEADER = [
  "product_id", "product_name", "slug", "primary_subcategory_id", "short_description", "long_description", "product_type",
  "material_family", "food_contact_status", "brand_or_range", "is_customisable", "is_active", "source_confidence",
  "internal_notes", "related_product_ids",
];
const VARIANT_HEADER = [
  "variant_id", "product_id", "variant_name", "variant_code", "capacity_value", "capacity_unit", "length_value", "width_value",
  "height_value", "dimension_unit", "diameter_value", "diameter_unit", "dimensions_text", "material", "gsm", "ply", "flute",
  "colour", "wall_type", "lid_included", "lid_compatibility", "window_type", "pack_quantity", "minimum_order_quantity",
  "is_active", "variant_notes",
];
const OFFER_HEADER = [
  "supplier_offer_id", "variant_id", "supplier_id", "supplier_name", "supplier_product_name", "supplier_product_code",
  "supplier_material", "supplier_dimensions", "supplier_gsm", "supplier_pack_quantity", "price_value", "price_currency",
  "price_unit", "moq", "source_id", "verification_status",
];
const MAP_HEADER = ["product_id", "category_id", "placement_type"];
const MEDIA_HEADER = ["media_id", "owner_type", "owner_id", "media_url_or_path", "media_role", "source", "rights_status", "alt_text"];
const SOURCE_HEADER = ["source_id", "source_name", "source_product_name", "source_file_or_url", "product_id", "variant_id", "mapping_status", "mapping_notes"];

// A variant is published only when at least one mapped (not needs_review) source supports it and its product is active.
const mappedVariantIds = new Set(sources.filter((s) => s.mapping_status === "mapped" && s.variant_id).map((s) => s.variant_id));
for (const v of variants.values()) {
  const active = productById.get(v.product_id).is_active === "TRUE" && mappedVariantIds.has(v.variant_id);
  v.is_active = active ? "TRUE" : "FALSE";
}

const placements = PRODUCTS.flatMap((p) => [
  { product_id: p.product_id, category_id: p.primary_subcategory_id, placement_type: "primary" },
  ...p.secondary.map((c) => ({ product_id: p.product_id, category_id: c, placement_type: "secondary" })),
]);

fs.mkdirSync(OUT_DIR, { recursive: true });
writeCsv("products.csv", PRODUCT_HEADER, PRODUCTS);
writeCsv("variants.csv", VARIANT_HEADER, [...variants.values()]);
writeCsv("supplier_offers.csv", OFFER_HEADER, offers);
writeCsv("product_category_map.csv", MAP_HEADER, placements);
writeCsv("media.csv", MEDIA_HEADER, []);
writeCsv("source_records.csv", SOURCE_HEADER, sources);

const by = (arr, k) => arr.reduce((acc, x) => ((acc[x[k]] = (acc[x[k]] ?? 0) + 1), acc), {});
console.log("extract-catalogue: wrote data/catalogue/*.csv");
console.log(`  products ${PRODUCTS.length}, variants ${variants.size}, supplier offers ${offers.length}, placements ${placements.length}, source records ${sources.length}`);
console.log(`  source records by supplier: ${JSON.stringify(by(sources, "source_name"))}`);
console.log(`  source records by status:   ${JSON.stringify(by(sources, "mapping_status"))}`);
