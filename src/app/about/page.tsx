import type { Metadata } from "next";
import Link from "next/link";
import { QuoteBand } from "@/components/home/QuoteBand";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";
import { categoryHref, getCategoryTree } from "@/lib/catalogue";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Hindustan Packaging",
  description:
    "Hindustan Packaging (HindPack) manufactures and supplies corrugated boxes and paper packaging for food service, retail, e-commerce and industry.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const categories = getCategoryTree();
  return (
    <>
      <Section className="pb-8 pt-8 lg:pb-12 lg:pt-12">
        <Container>
          <PageHeader
            title={`About ${site.name}`}
            intro="Hindustan Packaging, also known as HindPack, makes and supplies corrugated boxes and paper packaging for food service, retail, e-commerce and industry."
          >
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
          </PageHeader>
        </Container>
      </Section>

      <Container className="pb-12 lg:pb-20">
        <section aria-labelledby="make-title" className="border-t border-rule py-10 lg:py-14">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
            <h2 id="make-title" className="font-heading text-h2 lg:col-span-4">
              What we make
            </h2>
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
              {categories.map((c) => (
                <li key={c.category_id} className="border-b border-rule py-4">
                  <h3 className="font-subheading text-lg">
                    <Link href={categoryHref(c)} className="link">
                      {c.name}
                    </Link>
                  </h3>
                  {c.description ? <p className="mt-1 text-[0.9375rem] text-slate">{c.description}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="custom-title" className="border-t border-rule py-10 lg:py-14">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
            <h2 id="custom-title" className="font-heading text-h2 lg:col-span-4">
              Made to your size
            </h2>
            <div className="space-y-4 lg:col-span-8 [&_p]:max-w-[68ch]">
              <p>
                For corrugated boxes, you give us the inside length, width and height. We make the box to that size, in the style, ply and print you choose. Board comes in 3, 5 and 7-ply.
              </p>
              <p>
                Draw your box on the{" "}
                <Link href="/custom-packaging" className="link">
                  custom boxes page
                </Link>{" "}
                to see the flat dieline for your size before you send a request.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="work-title" className="border-t border-rule py-10 lg:py-14">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
            <h2 id="work-title" className="font-heading text-h2 lg:col-span-4">
              How we work
            </h2>
            <div className="space-y-4 lg:col-span-8 [&_p]:max-w-[68ch]">
              <p>
                Every order follows the same five steps: enquiry, sample, approval, production and dispatch. You approve the size, board and print before anything is made.
              </p>
              <p>
                <Link href="/how-we-work" className="link">
                  Read how ordering works
                </Link>
              </p>
            </div>
          </div>
        </section>
      </Container>

      <QuoteBand />
    </>
  );
}
