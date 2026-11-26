import "server-only";

import data from "@/generated/catalogue.json";
import type { Catalogue, Category, Product, Variant } from "./types";

export type * from "./types";

const catalogue = data as unknown as Catalogue;

/** Variant without supplier offers — safe to pass to Client Components. */
export type PublicVariant = Omit<Variant, "supplier_offers">;
/** Product without supplier data — safe to pass to Client Components. */
export type PublicProduct = Omit<Product, "variants"> & { variants: PublicVariant[] };

export type CategoryNode = Category & { children: Category[] };

const byOrder = (a: Category, b: Category) => a.display_order - b.display_order;

export function getCatalogueCounts() {
  return catalogue.counts;
}

/** Active top-level categories with their active subcategories, in navigation order. */
export function getCategoryTree(): CategoryNode[] {
  const active = catalogue.categories.filter((c) => c.is_active);
  return active
    .filter((c) => !c.parent_category_id)
    .sort(byOrder)
    .map((c) => ({
      ...c,
      children: active.filter((s) => s.parent_category_id === c.category_id).sort(byOrder),
    }));
}

export function getCategoryById(id: string): Category | undefined {
  return catalogue.categories.find((c) => c.category_id === id);
}

export function getCategoryBySlug(slug: string): CategoryNode | undefined {
  return getCategoryTree().find((c) => c.slug === slug);
}

export function getSubcategory(categorySlug: string, subcategorySlug: string) {
  const category = getCategoryBySlug(categorySlug);
  const subcategory = category?.children.find((s) => s.slug === subcategorySlug);
  return category && subcategory ? { category, subcategory } : undefined;
}

function activeProducts(): Product[] {
  return catalogue.products.filter((p) => {
    if (!p.is_active) return false;
    const sub = getCategoryById(p.category.subcategory_id);
    return Boolean(sub?.is_active);
  });
}

/** Products placed in a subcategory, primary placements first, then secondary mappings. */
export function getProductsInSubcategory(subcategoryId: string): Product[] {
  const all = activeProducts();
  const primary = all.filter((p) => p.category.subcategory_id === subcategoryId);
  const secondary = all.filter(
    (p) => p.category.subcategory_id !== subcategoryId && p.secondary_subcategory_ids.includes(subcategoryId),
  );
  return [...primary, ...secondary];
}

export function getProductsInCategory(categoryId: string): Product[] {
  const category = getCategoryTree().find((c) => c.category_id === categoryId);
  if (!category) return [];
  const seen = new Set<string>();
  const result: Product[] = [];
  for (const sub of category.children) {
    for (const p of getProductsInSubcategory(sub.category_id)) {
      if (!seen.has(p.product_id)) {
        seen.add(p.product_id);
        result.push(p);
      }
    }
  }
  return result;
}

export function getAllProducts(): Product[] {
  return activeProducts();
}

export function getProductBySlug(slug: string): Product | undefined {
  return activeProducts().find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return activeProducts().find((p) => p.product_id === id);
}

export function getRelatedProducts(product: Product): Product[] {
  return product.related_product_ids
    .map((id) => getProductById(id))
    .filter((p): p is Product => Boolean(p));
}

/** Primary breadcrumb placement for a product. */
export function getPrimaryPlacement(product: Product) {
  const category = getCategoryById(product.category.category_id);
  const subcategory = getCategoryById(product.category.subcategory_id);
  return category && subcategory ? { category, subcategory } : undefined;
}

export function toPublicProduct(product: Product): PublicProduct {
  return {
    ...product,
    variants: product.variants
      .filter((v) => v.is_active)
      .map((variant) => {
        const publicVariant: PublicVariant & { supplier_offers?: unknown } = { ...variant };
        delete publicVariant.supplier_offers;
        return publicVariant;
      }),
  };
}

export function productHref(product: Pick<Product, "slug">) {
  return `/product/${product.slug}`;
}

export function categoryHref(category: Pick<Category, "slug">) {
  return `/products/${category.slug}`;
}

export function subcategoryHref(category: Pick<Category, "slug">, subcategory: Pick<Category, "slug">) {
  return `/products/${category.slug}/${subcategory.slug}`;
}
