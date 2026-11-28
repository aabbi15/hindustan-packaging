import type { Metadata } from "next";
import Link from "next/link";
import { HomePhoto, isHomePhoto } from "@/components/home/HomePhoto";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui/primitives";
import {
  categoryHref,
  getCategoryTree,
  getProductsInCategory,
  getProductsInSubcategory,
  subcategoryHref,
} from "@/lib/catalogue";
import { plural } from "@/lib/catalogue-ui/format";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse corrugated boxes, paper cups, food packaging, paper bags, food-service essentials and industrial packaging from Hindustan Packaging.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  const categories = getCategoryTree();

  return (
    <Container className="pt-6 pb-28 lg:pt-8 lg:pb-20">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Products" }]} className="mb-6" />
      <PageHeader
        title="Products"
        intro="Choose a category, then pick a size. Add what you need to your enquiry and we will quote it, or ask for a custom size."
      />

      <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:mt-12 lg:gap-6 xl:grid-cols-3">
        {categories.map((category) => {
          const total = getProductsInCategory(category.category_id).length;
          return (
            <li key={category.category_id} className="flex flex-col rounded-card border border-rule bg-board p-3 sm:p-4">
              {isHomePhoto(category.slug) ? (
                <HomePhoto
                  photo={category.slug}
                  ratio="aspect-[16/9]"
                  className="rounded-card"
                  sizes="(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 92vw"
                />
              ) : null}
              <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
                <h2 className="font-heading text-h3">
                  <Link href={categoryHref(category)} className="link">
                    {category.name}
                  </Link>
                </h2>
                {category.description ? <p className="mt-1.5 text-[0.9375rem] text-slate">{category.description}</p> : null}
                <p className="font-condensed mt-2 text-sm font-medium tabular-nums">
                  {total > 0 ? plural(total, "product") : "Ask us for sizes and specs"}
                </p>
                <ul className="mt-3 border-t border-rule">
                  {category.children.map((sub) => {
                    const count = getProductsInSubcategory(sub.category_id).length;
                    return (
                      <li key={sub.category_id} className="border-b border-rule">
                        <Link
                          href={subcategoryHref(category, sub)}
                          className="flex min-h-11 items-center justify-between gap-3 py-2 text-[0.9375rem] hover:underline"
                        >
                          <span className="min-w-0">{sub.name}</span>
                          {count > 0 ? (
                            <span className="font-condensed text-sm tabular-nums text-slate">{count}</span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  href={categoryHref(category)}
                  className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-3 text-[0.9375rem] font-semibold underline underline-offset-4"
                >
                  View all {category.name.toLowerCase()}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="mt-12 rounded-card bg-flute p-5 sm:p-8 lg:mt-16">
        <h2 className="font-heading text-h2 max-w-[24ch]">Can’t find your size?</h2>
        <p className="mt-2 max-w-[60ch] text-slate">
          Tell us the size, material and quantity you need. We make boxes and packaging to your specification.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/custom-packaging" size="lg">
            Design a custom box
          </ButtonLink>
          <ButtonLink href="/quote" variant="secondary" size="lg">
            Request a quote
          </ButtonLink>
        </div>
      </section>
    </Container>
  );
}
