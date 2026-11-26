import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard, ProductGrid } from "@/components/catalogue/ProductCard";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui/primitives";
import {
  categoryHref,
  getCategoryBySlug,
  getCategoryTree,
  getProductsInSubcategory,
  subcategoryHref,
  toPublicProduct,
} from "@/lib/catalogue";
import { plural } from "@/lib/catalogue-ui/format";

const MAX_PER_SUBCATEGORY = 8;

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return getCategoryTree().map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return {};
  return {
    title: category.name,
    description:
      category.description ??
      `${category.name} from Hindustan Packaging. Browse sizes and specifications, then request a quote.`,
    alternates: { canonical: categoryHref(category) },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const sections = category.children.map((sub) => ({
    sub,
    products: getProductsInSubcategory(sub.category_id),
  }));
  const filled = sections.filter((s) => s.products.length > 0);
  const empty = sections.filter((s) => s.products.length === 0);

  return (
    <Container className="pt-6 pb-28 lg:pt-8 lg:pb-20">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: category.name }]}
        className="mb-6"
      />
      <PageHeader title={category.name} intro={category.description} />

      <nav aria-label={`${category.name} subcategories`} className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {category.children.map((sub) => (
            <li key={sub.category_id}>
              <Link
                href={subcategoryHref(category, sub)}
                className="inline-flex min-h-11 items-center rounded-control border border-control bg-board px-3 text-[0.9375rem] hover:border-ink"
              >
                {sub.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {filled.length === 0 ? (
        <div className="mt-10 max-w-[60ch] rounded-card border border-rule bg-board p-5 sm:p-6">
          <h2 className="font-subheading text-h3">Sizes for this category are not listed online yet</h2>
          <p className="mt-2 text-slate">Tell us what you need and we will send specifications and a quote.</p>
          <ButtonLink href="/quote" size="lg" className="mt-4">
            Request a quote
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-10 space-y-12 lg:space-y-16">
          {filled.map(({ sub, products }) => (
            <section key={sub.category_id} aria-labelledby={`sub-${sub.slug}`} className="scroll-mt-24">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <div>
                  <h2 id={`sub-${sub.slug}`} className="font-heading text-h2">
                    {sub.name}
                  </h2>
                  {sub.description ? <p className="mt-1 max-w-[68ch] text-slate">{sub.description}</p> : null}
                </div>
                <Link
                  href={subcategoryHref(category, sub)}
                  className="inline-flex min-h-11 items-center text-[0.9375rem] font-semibold underline underline-offset-4"
                >
                  {products.length > MAX_PER_SUBCATEGORY
                    ? `View all ${plural(products.length, "product")}`
                    : `View ${sub.name.toLowerCase()}`}
                </Link>
              </div>
              <ProductGrid>
                {products.slice(0, MAX_PER_SUBCATEGORY).map((p) => (
                  <ProductCard key={p.product_id} product={toPublicProduct(p)} />
                ))}
              </ProductGrid>
            </section>
          ))}
        </div>
      )}

      {filled.length > 0 && empty.length > 0 ? (
        <section className="mt-12 border-t border-rule pt-8">
          <h2 className="font-subheading text-h3">Also in {category.name.toLowerCase()}</h2>
          <p className="mt-1 max-w-[60ch] text-slate">
            These are not listed online yet. <Link href="/quote" className="link font-semibold text-ink">Ask us</Link> for sizes and
            specifications.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {empty.map(({ sub }) => (
              <li key={sub.category_id}>
                <Link href={subcategoryHref(category, sub)} className="link inline-flex min-h-11 items-center">
                  {sub.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Container>
  );
}
