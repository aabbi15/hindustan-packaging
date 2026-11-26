import type { Measure } from "@/lib/catalogue/types";
import type { UiProduct, UiVariant } from "./types";

export const NBSP = "\u00a0";

function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v ? v : null;
}

export function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** "wall_type" -> "Wall type". */
export function humanize(value: string): string {
  const s = value.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function unitLabel(unit: string): string {
  const u = unit.trim();
  if (u.toLowerCase() === "inch" || u.toLowerCase() === "inches") return "in";
  return u;
}

/** "100 ml" */
export function formatCapacity(measure: Measure | null | undefined): string | null {
  if (!measure || measure.value == null) return null;
  return `${formatNumber(measure.value)}${NBSP}${unitLabel(measure.unit)}`;
}

/** "62 × 45 × 60 mm". Structured dimensions win over the verbatim text. */
export function formatDimensions(variant: Pick<UiVariant, "dimensions" | "dimensions_text">): string | null {
  const d = variant.dimensions;
  if (d) {
    const { length: l, width: w, height: h, diameter: dia } = d;
    const parts: string[] = [];
    if (dia != null) parts.push(`⌀ ${formatNumber(dia)}`);
    if (l != null && w != null && h != null) {
      parts.push(`${formatNumber(l)} × ${formatNumber(w)} × ${formatNumber(h)}`);
    } else {
      if (l != null) parts.push(`L ${formatNumber(l)}`);
      if (w != null) parts.push(`W ${formatNumber(w)}`);
      if (h != null) parts.push(`H ${formatNumber(h)}`);
    }
    if (parts.length > 0) return `${parts.join(" × ")}${NBSP}${unitLabel(d.unit)}`;
  }
  return clean(variant.dimensions_text);
}

export function formatDiameter(variant: Pick<UiVariant, "dimensions">): string | null {
  const d = variant.dimensions;
  if (!d || d.diameter == null) return null;
  return `${formatNumber(d.diameter)}${NBSP}${unitLabel(d.unit)}`;
}

export function formatWallType(value: string | null): string | null {
  const v = clean(value);
  return v ? humanize(v) : null;
}

export function formatPacking(value: string | null): string | null {
  const v = clean(value);
  if (!v) return null;
  return /^\d[\d,]*$/.test(v) ? `${v}${NBSP}pcs` : v;
}

export function formatPly(ply: number | null): string | null {
  return ply == null ? null : `${ply}-ply`;
}

export function formatLidIncluded(value: boolean | null): string | null {
  if (value == null) return null;
  return value ? "Yes" : "No";
}

export function formatWindow(value: string | null): string | null {
  const v = clean(value);
  if (!v) return null;
  return /^(none|no|no_window)$/i.test(v) ? "No window" : humanize(v);
}

export function formatQuantity(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n);
}

export function formatMoq(n: number | null): string | null {
  return n == null ? null : formatQuantity(n);
}

export function textValue(value: string | null | undefined): string | null {
  return clean(value);
}

function capacityRange(variants: UiVariant[]): string | null {
  const caps = variants.map((v) => v.capacity).filter((c): c is Measure => Boolean(c) && c!.value != null);
  if (caps.length < 2) return null;
  const unit = caps[0].unit;
  if (!caps.every((c) => c.unit === unit)) return null;
  const values = caps.map((c) => c.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return null;
  return `${formatNumber(min)}–${formatNumber(max)}${NBSP}${unitLabel(unit)}`;
}

/**
 * One-line option summary for listing cards, e.g. "12 sizes, 4–20 oz" or "Made to your size".
 * Returns null when there is nothing factual to say.
 */
export function optionSummary(product: Pick<UiProduct, "variants" | "is_customisable">, matched?: number): string | null {
  const variants = product.variants;
  const n = variants.length;
  if (n === 0) return product.is_customisable ? "Made to your size" : null;

  const distinctSizes = new Set(
    variants.map((v) => formatCapacity(v.capacity) ?? formatDimensions(v) ?? "").filter(Boolean),
  );
  const word = distinctSizes.size > 1 ? ["size", "sizes"] : ["option", "options"];

  if (n === 1) {
    return formatCapacity(variants[0].capacity) ?? formatDimensions(variants[0]) ?? `1 ${word[0]}`;
  }

  const count =
    matched != null && matched < n ? `${matched} of ${n} ${word[1]} match` : `${n} ${word[1]}`;
  const range = capacityRange(variants);
  return range ? `${count}, ${range}` : count;
}

/** Labels for the variant chips. Disambiguates variants that share a name. */
export function variantChipLabels(variants: UiVariant[]): Map<string, string> {
  const labels = new Map<string, string>();
  const byName = new Map<string, UiVariant[]>();
  for (const v of variants) {
    const list = byName.get(v.variant_name) ?? [];
    list.push(v);
    byName.set(v.variant_name, list);
  }
  for (const [name, group] of byName) {
    if (group.length === 1) {
      labels.set(group[0].variant_id, name);
      continue;
    }
    const candidates: Array<(v: UiVariant) => string | null> = [
      (v) => formatCapacity(v.capacity),
      formatDimensions,
      (v) => clean(v.gsm) && `${v.gsm} GSM`,
      (v) => clean(v.colour),
      (v) => clean(v.material),
      (v) => formatWallType(v.wall_type),
    ];
    const pick = candidates.find((get) => new Set(group.map((v) => get(v) ?? "")).size > 1);
    group.forEach((v, i) => {
      const extra = pick?.(v);
      labels.set(v.variant_id, extra ? `${name} (${extra})` : `${name} (${i + 1})`);
    });
  }
  return labels;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** What the variants of a product differ by, in buyer words: "size", "ply", "colour" or the neutral "option". */
export function variantNoun(variants: UiVariant[]): string {
  const differs = (get: (v: UiVariant) => string | null) => new Set(variants.map((v) => get(v) ?? "")).size > 1;
  if (differs((v) => formatCapacity(v.capacity)) || differs((v) => formatDimensions(v))) return "size";
  if (differs((v) => formatPly(v.ply))) return "ply";
  if (differs((v) => clean(v.colour))) return "colour";
  return "option";
}
