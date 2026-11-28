import Link from "next/link";
import { cn } from "@/lib/cn";
import { getCategoryById, productHref } from "@/lib/catalogue";
import { optionSummary } from "@/lib/catalogue-ui/format";
import type { UiProduct } from "@/lib/catalogue-ui/types";
import { ProductThumb } from "./ProductImage";
import { HomePhoto, isHomePhoto } from "@/components/home/HomePhoto";

/** Photo of the product's category, shown only when a product has no photo of its own. */
export function categoryPhotoKey(product: Pick<UiProduct, "category">) {
  const slug = getCategoryById(product.category.category_id)?.slug;
  return slug && isHomePhoto(slug) ? slug : null;
}

/** One card per product family (never per size). The title link is stretched over the whole card. */
export function ProductCard({
  product,
  variantId,
  matchedCount,
}: {
  product: UiProduct;
  /** Opens the product with this variant preselected (used when filters narrowed the sizes). */
  variantId?: string;
  matchedCount?: number;
}) {
  const summary = optionSummary(product, matchedCount);
  const href = variantId ? `${productHref(product)}?v=${encodeURIComponent(variantId)}` : productHref(product);

  return (
    <article className="zoom-group relative flex h-full flex-col rounded-card border border-rule bg-board transition-colors duration-150 hover:border-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ink">
      <div className="p-1.5 sm:p-2">
        {product.media.length > 0 ? (
          <ProductThumb media={product.media} name={product.product_name} />
        ) : categoryPhotoKey(product) ? (
          <HomePhoto
            photo={categoryPhotoKey(product)!}
            className="rounded-card"
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
          />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-2 pb-4 sm:px-4">
        <h3 className="font-subheading text-base leading-snug sm:text-lg">
          <Link
            href={href}
            className="break-words outline-none after:absolute after:inset-0 after:content-['']"
          >
            {product.product_name}
          </Link>
        </h3>
        {product.short_description ? (
          <p className="line-clamp-2 text-sm text-slate">{product.short_description}</p>
        ) : null}
        <div className="mt-auto flex flex-col gap-2 pt-2">
          {summary ? <p className="font-condensed text-sm font-medium tabular-nums">{summary}</p> : null}
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
            View product
          </span>
        </div>
      </div>
    </article>
  );
}

/** 2 columns on phones, 3 on tablets, 4 on desktop. With a filter sidebar, 4 only from xl. */
export function ProductGrid({ children, withSidebar = false }: { children: React.ReactNode; withSidebar?: boolean }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:gap-5",
        withSidebar ? "xl:grid-cols-4" : "lg:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}
