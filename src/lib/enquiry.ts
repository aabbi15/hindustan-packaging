export type CatalogueEnquiryItem = {
  kind: "catalogue";
  /** `${productId}:${variantId ?? "any"}` */
  key: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantId: string | null;
  variantName: string | null;
  quantity: number | null;
};

export type CustomBoxEnquiryItem = {
  kind: "custom_box";
  key: string;
  style: string;
  length: number | null;
  width: number | null;
  height: number | null;
  unit: "mm" | "cm" | "inch";
  ply: number | null;
  printing: string | null;
  quantity: number | null;
};

export type EnquiryItem = CatalogueEnquiryItem | CustomBoxEnquiryItem;

export const ENQUIRY_STORAGE_KEY = "hp-enquiry-v1";

export function catalogueItemKey(productId: string, variantId: string | null) {
  return `${productId}:${variantId ?? "any"}`;
}
