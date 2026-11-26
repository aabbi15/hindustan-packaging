import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { FilterPanel } from "@/components/catalogue/FilterPanel";
import { FilterSheet } from "@/components/catalogue/FilterSheet";
import { ProductCard, ProductGrid } from "@/components/catalogue/ProductCard";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui/primitives";
import {
  getCategoryTree,
  getProductsInSubcategory,
  getSubcategory,
  subcategoryHref,
  toPublicProduct,
} from "@/lib/catalogue";
import { buildListing, selectionsToQuery, withoutValue } from "@/lib/catalogue-ui/filters";
import { plural } from "@/lib/catalogue-ui/format";

type Props = {
  params: Promise<{ category: string; subcategory: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function generateStaticParams() {
  return getCategoryTree().flatMap((c) => c.children.map((s) => ({ category: c.slug, subcategory: s.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: categorySlug, subcategory: subcategorySlug } = await params;
  const found = getSubcategory(categorySlug, subcategorySlug);
  if (!found) return {};
  const { category, subcategory } = found;
  return {
    title: `${subcategory.name} — sizes and specs`,
    description:
      subcategory.description ??
      `${subcategory.name} in ${category.name.toLowerCase()} from Hindustan Packaging. Compare sizes and specifications, then request a quote.`,
    // Filtered URLs are shareable but the canonical page is the unfiltered listing.
    alternates: { canonical: subcategoryHref(category, subcategory) },
  };
}

export default async function SubcategoryPage({ params, searchParams }: Props) {
  const [{ category: categorySlug, subcategory: subcategorySlug }, query] = await Promise.all([params, searchParams]);
  const found = getSubcategory(categorySlug, subcategorySlug);
  if (!found) notFound();
  const { category, subcategory } = found;

  const basePath = subcategoryHref(category, subcategory);
  const products = getProductsInSubcategory(subcategory.category_id).map(toPublicProduct);
  const listing = buildListing(products, category.category_id, query);
  const { groups, selections, matches, chips, variantFilterActive } = listing;
  const hasFilters = groups.length > 0;

  return (
    <Container className="pt-6 pb-28 lg:pt-8 lg:pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: category.name, href: `/products/${category.slug}` },
          { label: subcategory.name },
        ]}
        className="mb-6"
      />
      <PageHeader title={subcategory.name} intro={subcategory.description} />

      {products.length === 0 ? (
        <EmptyState
          title={`${subcategory.name} are not listed online yet`}
          body="Tell us the size, material and quantity you need and we will send specifications and a quote."
        />
      ) : (
        <div className="mt-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
          {hasFilters ? (
            <aside aria-label="Filters" className="hidden lg:block">
              <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain pr-2">
                <h2 className="font-heading mb-3 text-h3">Filters</h2>
                <FilterPanel groups={groups} basePath={basePath} />
              </div>
            </aside>
          ) : null}

          <div className={hasFilters ? "min-w-0" : "min-w-0 lg:col-span-2"}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="font-condensed text-[0.9375rem] font-medium tabular-nums">
                {plural(matches.length, "product")}
                {chips.length > 0 ? ` of ${products.length}` : ""}
              </p>
              {hasFilters ? (
                <FilterSheet
                  groups={groups}
                  basePath={basePath}
                  activeCount={chips.length}
                  resultCount={matches.length}
                />
              ) : null}
            </div>

            {chips.length > 0 ? (
              <ul aria-label="Active filters" className="mb-5 flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <li key={`${chip.id}:${chip.value}`}>
                    <Link
                      href={`${basePath}${selectionsToQuery(withoutValue(selections, chip.id, chip.value))}`}
                      scroll={false}
                      aria-label={`Remove filter ${chip.groupLabel}: ${chip.label}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-ink bg-board px-3 text-[0.9375rem] hover:bg-flute"
                    >
                      {chip.label}
                      <X aria-hidden className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={basePath} scroll={false} className="link inline-flex min-h-11 items-center px-1 text-[0.9375rem] font-semibold">
                    Clear all
                  </Link>
                </li>
              </ul>
            ) : null}

            {matches.length === 0 ? (
              <EmptyState
                title="No products match these filters"
                body="Remove a filter to see more, or ask us for a size that is not listed."
                action={
                  <ButtonLink href={basePath} variant="secondary" size="lg" scroll={false}>
                    Clear filters
                  </ButtonLink>
                }
              />
            ) : (
              <ProductGrid withSidebar={hasFilters}>
                {matches.map(({ product, matchedVariants }) => {
                  const narrowed = variantFilterActive && matchedVariants.length < product.variants.length;
                  return (
                    <ProductCard
                      key={product.product_id}
                      product={product}
                      variantId={narrowed ? matchedVariants[0].variant_id : undefined}
                      matchedCount={narrowed ? matchedVariants.length : undefined}
                    />
                  );
                })}
              </ProductGrid>
            )}
          </div>
        </div>
      )}

      {category.children.length > 1 ? (
        <nav aria-label={`More in ${category.name}`} className="mt-14 border-t border-rule pt-8">
          <h2 className="font-subheading text-h3">More in {category.name.toLowerCase()}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {category.children
              .filter((s) => s.category_id !== subcategory.category_id)
              .map((s) => (
                <li key={s.category_id}>
                  <Link
                    href={subcategoryHref(category, s)}
                    className="inline-flex min-h-11 items-center rounded-control border border-control bg-board px-3 text-[0.9375rem] hover:border-ink"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      ) : null}
    </Container>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="mt-6 max-w-[60ch] rounded-card border border-rule bg-board p-5 sm:p-6">
      <h2 className="font-subheading text-h3">{title}</h2>
      <p className="mt-2 text-slate">{body}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {action}
        <ButtonLink href="/quote" size="lg" variant={action ? "secondary" : "primary"}>
          Request a quote
        </ButtonLink>
        <ButtonLink href="/custom-packaging" size="lg" variant={action ? "ghost" : "secondary"}>
          Ask for a custom size
        </ButtonLink>
      </div>
    </div>
  );
}
