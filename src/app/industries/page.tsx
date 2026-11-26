import type { Metadata } from "next";
import Link from "next/link";
import { getIndustries } from "@/components/home/industries";
import { QuoteBand } from "@/components/home/QuoteBand";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Packaging for industry and food service",
  description:
    "Corrugated boxes, partitions and paper food packaging for pharmaceutical, FMCG, textile, engineering, food and beverage, chemical, electronics, automotive, ceramic, glass, e-commerce and food service.",
  alternates: { canonical: "/industries" },
};

export default function IndustriesPage() {
  const industries = getIndustries();
  return (
    <>
      <Section className="pb-6 pt-8 lg:pb-10 lg:pt-12">
        <Container className="space-y-10">
          <PageHeader
            title="Packaging for your industry"
            intro="What each industry usually needs in a box, with links to the products that cover it. If your product is not listed, send us its size and weight and we will suggest a box."
          >
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Industries" }]} />
          </PageHeader>

          <nav aria-label="Industries on this page">
            <ul className="flex flex-wrap gap-2">
              {industries.map((i) => (
                <li key={i.id}>
                  <Link
                    href={`#${i.id}`}
                    className="inline-flex min-h-11 items-center rounded-control border border-control bg-board px-3 text-[0.9375rem] hover:border-ink"
                  >
                    {i.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </Section>

      <Container className="pb-12 lg:pb-20">
        <ul>
          {industries.map((i) => (
            <li key={i.id} id={i.id} className="scroll-mt-24 border-t border-rule py-8 lg:py-10">
              <div className="grid gap-4 lg:grid-cols-12 lg:gap-10">
                <h2 className="font-heading text-h2 lg:col-span-4">{i.name}</h2>
                <div className="space-y-4 lg:col-span-8">
                  <p className="max-w-[60ch]">{i.line}</p>
                  {i.links.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {i.links.map((l) => (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            className="inline-flex min-h-11 items-center rounded-control border border-control bg-board px-3 text-[0.9375rem] hover:border-ink hover:bg-lime"
                          >
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>

      <QuoteBand title="Tell us what you pack" body="Send the product size, weight and how many you ship. We will suggest a box style and quote it." />
    </>
  );
}
