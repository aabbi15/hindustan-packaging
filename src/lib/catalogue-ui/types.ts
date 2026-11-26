import type { Product, Variant } from "@/lib/catalogue/types";

/** Structural twins of PublicVariant / PublicProduct, importable from Client Components (no server-only). */
export type UiVariant = Omit<Variant, "supplier_offers">;
export type UiProduct = Omit<Product, "variants"> & { variants: UiVariant[] };
