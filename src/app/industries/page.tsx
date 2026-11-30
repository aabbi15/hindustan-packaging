import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Check } from "lucide-react";
import { ProductThumb } from "@/components/catalogue/ProductImage";
import { IndustryLinks } from "@/components/home/IndustryLinks";
import { getIndustries } from "@/components/home/industries";
import { QuoteBand } from "@/components/home/QuoteBand";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

// Guides go live on their publish date, so refresh hourly like the blog.
export const revalidate = 3600;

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
      <Section className="pb-8 pt-8 lg:pb-14 lg:pt-12">
        <Container className="space-y-8 lg:space-y-10">
          <PageHeader
            title="Packaging for your industry"
            intro="What each industry usually needs in a box, with example products and a guide for each. If your product is not listed, send us its size and weight and we will suggest a box."
          >
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Industries" }]} />
          </PageHeader>
          <nav aria-label="Industries on this page">
            <IndustryLinks variant="chips" />
          </nav>
        </Container>
      </Section>

      <Container className="pb-12 lg:pb-20">
        <ul>
          {industries.map((i, index) => (
            <Reveal
              as="li"
              key={i.id}
              id={i.id}
              className="scroll-mt-24 border-t border-rule py-10 lg:py-14"
            >
              <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-12">
                <div className={cn("lg:sticky lg:top-24 lg:col-span-5", index % 2 === 1 && "lg:order-last")}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-[#a9b8a0]">
                    <Image
                      src={i.image.src}
                      alt={i.image.alt}
                      fill
                      sizes="(min-width: 1280px) 500px, (min-width: 1024px) 40vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-7">
                  <div className="space-y-2">
                    <h2 className="font-heading text-h2">{i.name}</h2>
                    <p className="max-w-[60ch] text-slate">{i.line}</p>
                  </div>

                  <div>
                    <h3 className="font-subheading text-lg">What it usually needs</h3>
                    <ul className="mt-2 space-y-2">
                      {i.needs.map((n) => (
                        <li key={n} className="flex gap-2.5">
                          <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {i.products.length ? (
                    <div>
                      <h3 className="font-subheading text-lg">Products to start with</h3>
                      <ul className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                        {i.products.map((p) => (
                          <li key={p.href}>
                            <Link
                              href={p.href}
                              className="zoom-group group block h-full rounded-card border border-rule bg-board p-1 transition-colors duration-150 hover:border-ink sm:p-1.5"
                            >
                              <ProductThumb media={p.media} name={p.name} />
                              <span className="block px-1.5 pb-2 pt-1.5 text-sm font-medium leading-snug sm:text-[0.9375rem]">{p.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {i.post ? (
                      <Link
                        href={i.post.href}
                        className="group flex min-w-0 items-start gap-3 rounded-card border border-rule bg-flute/50 p-3 transition-colors duration-150 hover:border-ink sm:max-w-[26rem]"
                      >
                        <BookOpen aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                        <span className="min-w-0">
                          <span className="block text-sm text-slate">Read the guide</span>
                          <span className="block font-medium leading-snug underline-offset-4 group-hover:underline">{i.post.title}</span>
                        </span>
                      </Link>
                    ) : (
                      <span />
                    )}
                    <ButtonLink href="/quote" className="shrink-0 max-sm:w-full">
                      Get a quote for {i.name}
                    </ButtonLink>
                  </div>

                  {i.links.length ? (
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem]">
                      <span className="text-slate">Browse:</span>
                      {i.links.map((l) => (
                        <Link key={l.href} href={l.href} className="inline-flex min-h-8 items-center gap-1 link">
                          {l.label}
                        </Link>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>

      <QuoteBand title="Tell us what you pack" body="Send the product size, weight and how many you ship. We will suggest a box style and quote it." />
    </>
  );
}
