import {
  formatCapacity,
  formatDimensions,
  formatLidIncluded,
  formatMoq,
  formatPacking,
  formatPly,
  formatWallType,
  formatWindow,
  textValue,
} from "./format";
import type { UiVariant } from "./types";

export type SpecField = {
  key: string;
  label: string;
  value: (variant: UiVariant) => string | null;
  /** Right-align / tabular in tables. */
  numeric?: boolean;
  /** Long free text; allowed to wrap in tables. */
  wrap?: boolean;
};

/** Every spec we know how to show, in display order. Fields without a value in any variant are dropped by getSpecFields. */
export const SPEC_FIELDS: SpecField[] = [
  { key: "capacity", label: "Capacity", value: (v) => formatCapacity(v.capacity) },
  { key: "dimensions", label: "Dimensions", value: (v) => formatDimensions(v) },
  { key: "material", label: "Material", value: (v) => textValue(v.material) },
  { key: "gsm", label: "GSM", value: (v) => textValue(v.gsm) },
  { key: "ply", label: "Ply", value: (v) => formatPly(v.ply) },
  { key: "flute", label: "Flute", value: (v) => textValue(v.flute) },
  { key: "wall_type", label: "Wall type", value: (v) => formatWallType(v.wall_type) },
  { key: "colour", label: "Colour", value: (v) => textValue(v.colour) },
  { key: "lid_included", label: "Lid included", value: (v) => formatLidIncluded(v.lid_included) },
  { key: "window_type", label: "Window", value: (v) => formatWindow(v.window_type) },
  { key: "pack_quantity", label: "Packing", value: (v) => formatPacking(v.pack_quantity) },
  { key: "moq", label: "Minimum order", value: (v) => formatMoq(v.minimum_order_quantity) },
  { key: "notes", label: "Notes", value: (v) => textValue(v.variant_notes), wrap: true },
];

/** Spec fields that have a value in at least one variant. */
export function getSpecFields(variants: UiVariant[]): SpecField[] {
  return SPEC_FIELDS.filter((f) => variants.some((v) => f.value(v) !== null));
}

export function specRows(variant: UiVariant, fields: SpecField[]): Array<{ key: string; label: string; value: string }> {
  return fields.flatMap((f) => {
    const value = f.value(variant);
    return value === null ? [] : [{ key: f.key, label: f.label, value }];
  });
}
