import type { CustomBoxEnquiryItem, EnquiryItem } from "@/lib/enquiry";

export type PickerProduct = {
  productId: string;
  productName: string;
  productSlug: string;
  /** Top-level category name, used to group the picker. */
  group: string;
  variants: { variantId: string; variantName: string }[];
};

export const BOX_STYLES = [
  { value: "RSC", label: "RSC (regular slotted carton)" },
  { value: "HSC", label: "HSC (half slotted carton)" },
  { value: "FOL", label: "FOL (full overlap)" },
  { value: "Telescope", label: "Telescope box" },
  { value: "Die-cut mailer", label: "Die-cut mailer" },
  { value: "Other", label: "Other or not sure" },
] as const;

export const PLY_OPTIONS = [
  { value: "3", label: "3-ply" },
  { value: "5", label: "5-ply" },
  { value: "7", label: "7-ply" },
  { value: "", label: "Not sure" },
] as const;

export const PRINT_OPTIONS = [
  { value: "None", label: "No print" },
  { value: "1\u20132 colour", label: "1\u20132 colour" },
  { value: "3\u20134 colour", label: "3\u20134 colour" },
  { value: "Not sure", label: "Not sure" },
] as const;

export const UNIT_OPTIONS = [
  { value: "mm", label: "mm" },
  { value: "cm", label: "cm" },
  { value: "inch", label: "inch" },
] as const;

const THIN = "\u2009";

export function formatBoxSize(item: Pick<CustomBoxEnquiryItem, "length" | "width" | "height" | "unit">) {
  const parts = [item.length, item.width, item.height];
  if (parts.some((p) => p === null)) return null;
  return `${parts.join(`${THIN}\u00d7${THIN}`)}${THIN}${item.unit === "inch" ? "in" : item.unit}`;
}

export function describeItem(item: EnquiryItem): { title: string; detail: string } {
  if (item.kind === "catalogue") {
    return { title: item.productName, detail: item.variantName ?? "Any size or variant" };
  }
  const bits = [
    formatBoxSize(item) ?? "Size not given",
    item.ply ? `${item.ply}-ply` : "Ply not sure",
    item.printing ? (item.printing === "None" ? "No print" : `Print: ${item.printing}`) : null,
  ].filter(Boolean);
  return { title: `Custom ${item.style} box`, detail: bits.join(", ") };
}

export function domIdFromKey(key: string) {
  return key.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export const SUBMITTED_FLAG = "hp-quote-submitted";
export const DRAFT_KEY = "hp-quote-draft-v1";
