import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Section } from "@/components/ui/primitives";
import { categoryHref, getCategoryTree } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  const categories = getCategoryTree();
  return (
    <Section className="pb-16 pt-12 lg:pb-28 lg:pt-20">
      <Container className="max-w-3xl space-y-8">
        <div className="space-y-4">
          <h1 className="font-heading text-h1">We can&apos;t find that page</h1>
          <p className="max-w-[56ch] text-lg text-slate">
            The link may be old or mistyped. Browse our products, or send us the size and quantity you need and we will quote it.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/products" size="lg">
            Browse products
          </ButtonLink>
          <ButtonLink href="/quote" variant="secondary" size="lg">
            Get a quote
          </ButtonLink>
        </div>
        <nav aria-label="Product categories" className="border-t border-rule pt-6">
          <h2 className="font-subheading text-lg">Product categories</h2>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {categories.map((c) => (
              <li key={c.category_id}>
                <Link href={categoryHref(c)} className="link flex min-h-11 items-center">
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/custom-packaging" className="link flex min-h-11 items-center">
                Custom boxes
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
    </Section>
  );
}
