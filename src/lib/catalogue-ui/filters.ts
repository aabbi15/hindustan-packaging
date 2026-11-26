import {
  formatDiameter,
  formatPacking,
  formatWallType,
  formatWindow,
  humanize,
  textValue,
} from "./format";
import type { UiProduct, UiVariant } from "./types";

/**
 * Listing filters (taxonomy §7). Every filter is derived from the data on the page:
 * a filter only appears when at least two distinct values exist among the listed products.
 *
 * Semantics: values inside one filter are OR-ed, different filters are AND-ed. Variant-scoped filters
 * must all be satisfied by the SAME variant, so "double wall" + "12 oz" never matches a family that only
 * has double wall in 4 oz and single wall in 12 oz.
 */

type RawOption = { value: string; label: string; sort?: number };

type FilterDef = {
  id: string;
  label: string;
  scope: "product" | "variant";
  /** Options contributed by one product (scope "product") or one variant (scope "variant"). */
  options: (item: UiProduct & UiVariant) => RawOption[];
};

const ML_PER_UNIT: Record<string, number> = { ml: 1, cl: 10, l: 1000, litre: 1000, liter: 1000, oz: 29.5735, floz: 29.5735 };

const CAPACITY_BUCKETS = [
  { value: "to-250", label: "Up to 250 ml", max: 250 },
  { value: "250-500", label: "250–500 ml", max: 500 },
  { value: "500-1000", label: "500 ml–1 L", max: 1000 },
  { value: "over-1000", label: "Over 1 L", max: Infinity },
];

function capacityOption(v: UiVariant): RawOption[] {
  if (!v.capacity || v.capacity.value == null) return [];
  const factor = ML_PER_UNIT[v.capacity.unit.trim().toLowerCase().replace(/[.\s]/g, "")];
  if (!factor) return [];
  const ml = v.capacity.value * factor;
  const index = CAPACITY_BUCKETS.findIndex((b) => ml <= b.max);
  const bucket = CAPACITY_BUCKETS[index];
  return [{ value: bucket.value, label: bucket.label, sort: index }];
}

function textOption(value: string | null | undefined): RawOption[] {
  const v = textValue(value);
  return v ? [{ value: v, label: v }] : [];
}

function numericSort(text: string): number | undefined {
  const n = parseFloat(text.replace(/,/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

const asVariant = (item: unknown) => item as UiVariant;
const asProduct = (item: unknown) => item as UiProduct;

function shapeOption(v: UiVariant): RawOption[] {
  const d = v.dimensions;
  if (!d) return [];
  if (d.diameter != null && d.length == null && d.width == null) return [{ value: "round", label: "Round" }];
  if (d.length != null && d.width != null) return [{ value: "rectangular", label: "Rectangular or square" }];
  return [];
}

function materialOptions(p: UiProduct): RawOption[] {
  const fromVariants = p.variants.flatMap((v) => textOption(v.material));
  if (fromVariants.length > 0) return fromVariants;
  const family = textValue(p.material_family);
  return family ? [{ value: humanize(family), label: humanize(family) }] : [];
}

const DEFS: Record<string, Omit<FilterDef, "id">> = {
  form: {
    label: "Product type",
    scope: "product",
    options: (i) => {
      const t = textValue(asProduct(i).product_type);
      return t ? [{ value: t, label: humanize(t) }] : [];
    },
  },
  capacity: { label: "Capacity", scope: "variant", options: (i) => capacityOption(asVariant(i)) },
  wall: {
    label: "Wall type",
    scope: "variant",
    options: (i) => {
      const w = asVariant(i).wall_type;
      const label = formatWallType(w);
      return w && label ? [{ value: w, label }] : [];
    },
  },
  diameter: {
    label: "Diameter",
    scope: "variant",
    options: (i) => {
      const d = asVariant(i).dimensions?.diameter;
      const label = formatDiameter(asVariant(i));
      return d != null && label ? [{ value: String(d), label, sort: d }] : [];
    },
  },
  colour: { label: "Colour", scope: "variant", options: (i) => textOption(asVariant(i).colour) },
  material: { label: "Material", scope: "product", options: (i) => materialOptions(asProduct(i)) },
  gsm: {
    label: "GSM",
    scope: "variant",
    options: (i) => textOption(asVariant(i).gsm).map((o) => ({ ...o, sort: numericSort(o.value) })),
  },
  ply: {
    label: "Ply",
    scope: "variant",
    options: (i) => {
      const ply = asVariant(i).ply;
      return ply == null ? [] : [{ value: String(ply), label: `${ply}-ply`, sort: ply }];
    },
  },
  flute: { label: "Flute", scope: "variant", options: (i) => textOption(asVariant(i).flute) },
  lid: {
    label: "Lid",
    scope: "variant",
    options: (i) => {
      const l = asVariant(i).lid_included;
      return l == null ? [] : [{ value: l ? "yes" : "no", label: l ? "Lid included" : "No lid", sort: l ? 0 : 1 }];
    },
  },
  window: {
    label: "Window",
    scope: "variant",
    options: (i) => {
      const w = asVariant(i).window_type;
      const label = formatWindow(w);
      return w && label ? [{ value: w, label }] : [];
    },
  },
  shape: { label: "Shape", scope: "variant", options: (i) => shapeOption(asVariant(i)) },
  pack: {
    label: "Packing",
    scope: "variant",
    options: (i) => {
      const raw = textValue(asVariant(i).pack_quantity);
      const label = formatPacking(raw);
      return raw && label ? [{ value: raw, label, sort: numericSort(raw) }] : [];
    },
  },
  custom: {
    label: "Customisation",
    scope: "product",
    options: (i) =>
      asProduct(i).is_customisable
        ? [{ value: "custom", label: "Can be made to size", sort: 0 }]
        : [{ value: "standard", label: "Standard range", sort: 1 }],
  },
};

const BY_CATEGORY: Record<string, string[]> = {
  "CAT-FOOD": ["form", "capacity", "material", "shape", "lid", "window", "colour", "custom"],
  "CAT-CUPS": ["form", "capacity", "wall", "diameter", "colour", "material", "custom"],
  "CAT-BAGS": ["form", "material", "colour", "pack", "custom"],
  "CAT-ESSENTIALS": ["form", "diameter", "material", "gsm", "pack", "colour", "custom"],
  "CAT-SHIPPING": ["form", "ply", "flute", "material", "colour", "custom"],
  "CAT-INDUSTRIAL": ["form", "ply", "flute", "material", "custom"],
};
const DEFAULT_FILTERS = ["form", "material", "custom"];

const LABEL_OVERRIDES: Record<string, Record<string, string>> = {
  "CAT-SHIPPING": { form: "Box style" },
  "CAT-FOOD": { form: "Product form" },
};

function defsFor(categoryId: string): FilterDef[] {
  return (BY_CATEGORY[categoryId] ?? DEFAULT_FILTERS).map((id) => ({
    id,
    ...DEFS[id],
    label: LABEL_OVERRIDES[categoryId]?.[id] ?? DEFS[id].label,
  }));
}

export type FilterOptionView = { value: string; label: string; count: number; selected: boolean };
export type FilterGroupView = { id: string; label: string; options: FilterOptionView[] };
export type Selections = Record<string, string[]>;

export type ListingMatch = {
  product: UiProduct;
  /** Variants that satisfy every active variant filter; all variants when none is active. */
  matchedVariants: UiVariant[];
};

export type ActiveChip = { id: string; value: string; label: string; groupLabel: string };

type SearchParams = Record<string, string | string[] | undefined>;

function evaluate(product: UiProduct, defs: FilterDef[], selections: Selections): ListingMatch | null {
  const item = product as UiProduct & UiVariant;
  for (const def of defs) {
    const sel = selections[def.id];
    if (!sel?.length || def.scope !== "product") continue;
    if (!def.options(item).some((o) => sel.includes(o.value))) return null;
  }
  const variantDefs = defs.filter((d) => d.scope === "variant" && selections[d.id]?.length);
  if (variantDefs.length === 0) return { product, matchedVariants: product.variants };
  const matchedVariants = product.variants.filter((v) =>
    variantDefs.every((d) => d.options(v as UiProduct & UiVariant).some((o) => selections[d.id].includes(o.value))),
  );
  return matchedVariants.length > 0 ? { product, matchedVariants } : null;
}

function productOptions(product: UiProduct, def: FilterDef): RawOption[] {
  if (def.scope === "product") return def.options(product as UiProduct & UiVariant);
  return product.variants.flatMap((v) => def.options(v as UiProduct & UiVariant));
}

export function buildListing(products: UiProduct[], categoryId: string, params: SearchParams) {
  // 1. Which filters are worth showing: >= 2 distinct values among the listed products.
  const catalogue = new Map<string, Map<string, RawOption>>();
  const defs = defsFor(categoryId).filter((def) => {
    const seen = new Map<string, RawOption>();
    for (const p of products) for (const o of productOptions(p, def)) if (!seen.has(o.value)) seen.set(o.value, o);
    if (seen.size < 2) return false;
    catalogue.set(def.id, seen);
    return true;
  });

  // 2. Selections from the URL, ignoring values that don't exist.
  const selections: Selections = {};
  for (const def of defs) {
    const raw = params[def.id];
    const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((v) => catalogue.get(def.id)!.has(v));
    if (list.length) selections[def.id] = [...new Set(list)];
  }

  // 3. Results.
  const matches = products.flatMap((p) => {
    const m = evaluate(p, defs, selections);
    return m ? [m] : [];
  });

  // 4. Facet groups with counts (counts ignore the filter's own current selection, so options stay comparable).
  const groups: FilterGroupView[] = defs.map((def) => {
    const options = [...catalogue.get(def.id)!.values()].sort((a, b) =>
      a.sort != null && b.sort != null && a.sort !== b.sort
        ? a.sort - b.sort
        : a.label.localeCompare(b.label, "en", { numeric: true }),
    );
    return {
      id: def.id,
      label: def.label,
      options: options.map((o) => ({
        value: o.value,
        label: o.label,
        selected: selections[def.id]?.includes(o.value) ?? false,
        count: products.filter((p) => evaluate(p, defs, { ...selections, [def.id]: [o.value] })).length,
      })),
    };
  });

  const chips: ActiveChip[] = groups.flatMap((g) =>
    g.options.filter((o) => o.selected).map((o) => ({ id: g.id, value: o.value, label: o.label, groupLabel: g.label })),
  );

  const variantFilterActive = defs.some((d) => d.scope === "variant" && selections[d.id]?.length);

  return { groups, selections, matches, chips, variantFilterActive };
}

export function selectionsToQuery(selections: Selections): string {
  const qs = new URLSearchParams();
  for (const [id, values] of Object.entries(selections)) for (const v of values) qs.append(id, v);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export function groupsToSelections(groups: FilterGroupView[]): Selections {
  const out: Selections = {};
  for (const g of groups) {
    const sel = g.options.filter((o) => o.selected).map((o) => o.value);
    if (sel.length) out[g.id] = sel;
  }
  return out;
}

export function withoutValue(selections: Selections, id: string, value: string): Selections {
  const next: Selections = { ...selections, [id]: (selections[id] ?? []).filter((v) => v !== value) };
  if (!next[id].length) delete next[id];
  return next;
}
