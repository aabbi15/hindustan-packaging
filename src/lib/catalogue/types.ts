// Shape of the generated catalogue (data/generated/catalogue.json).
// Generated from data/catalogue/*.csv by scripts/build-catalogue.mjs — never edit the JSON by hand.

export type SourceConfidence = "verified" | "source_stated" | "inferred" | "needs_review";
export type VerificationStatus = "unverified" | "source_stated" | "verified" | "needs_review";
export type FoodContactStatus = "confirmed" | "not_confirmed" | "not_applicable";

export type Category = {
  category_id: string;
  name: string;
  slug: string;
  parent_category_id: string | null;
  description: string | null;
  display_order: number;
  is_active: boolean;
};

export type Measure = { value: number; unit: string };

export type Dimensions = {
  length?: number;
  width?: number;
  height?: number;
  diameter?: number;
  unit: string;
};

export type SupplierOffer = {
  supplier_offer_id: string;
  supplier_id: string;
  supplier_name: string;
  supplier_product_name: string;
  supplier_product_code: string | null;
  supplier_material: string | null;
  supplier_dimensions: string | null;
  supplier_gsm: string | null;
  supplier_pack_quantity: string | null;
  price_value: number | null;
  price_currency: string | null;
  price_unit: string | null;
  moq: number | null;
  source_id: string;
  verification_status: VerificationStatus;
};

export type Variant = {
  variant_id: string;
  variant_name: string;
  variant_code: string | null;
  capacity: Measure | null;
  dimensions: Dimensions | null;
  /** Verbatim dimension text when the source format can't be expressed as L/W/H/diameter (e.g. "Top dia 36; bottom dia 28; H 35"). */
  dimensions_text: string | null;
  material: string | null;
  gsm: string | null;
  ply: number | null;
  flute: string | null;
  colour: string | null;
  wall_type: string | null;
  lid_included: boolean | null;
  lid_compatibility: string[];
  window_type: string | null;
  pack_quantity: string | null;
  minimum_order_quantity: number | null;
  variant_notes: string | null;
  is_active: boolean;
  supplier_offers: SupplierOffer[];
};

export type Media = {
  media_id: string;
  owner_type: "product" | "variant";
  owner_id: string;
  media_url_or_path: string;
  media_role: "primary" | "gallery" | "packaging_detail" | "dimension_diagram";
  alt_text: string | null;
  source: string | null;
  rights_status: "owned" | "licensed" | "permission_pending" | "unknown";
};

export type Product = {
  product_id: string;
  product_name: string;
  slug: string;
  /** Primary placement: top-level category + subcategory. */
  category: { category_id: string; subcategory_id: string };
  /** Additional placements from product_category_map.csv (placement_type = secondary). */
  secondary_subcategory_ids: string[];
  short_description: string | null;
  long_description: string | null;
  product_type: string | null;
  material_family: string | null;
  food_contact_status: FoodContactStatus | null;
  brand_or_range: string | null;
  is_customisable: boolean;
  is_active: boolean;
  source_confidence: SourceConfidence;
  /** Product IDs of compatible accessories (e.g. lids for cups), resolved from lid_compatibility. */
  related_product_ids: string[];
  variants: Variant[];
  media: Media[];
};

export type Catalogue = {
  generated_at: string;
  counts: {
    categories: number;
    subcategories: number;
    product_families: number;
    variants: number;
    supplier_offers: number;
    media: number;
    source_records: number;
    unresolved_source_records: number;
  };
  categories: Category[];
  products: Product[];
};
