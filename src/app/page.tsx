import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { DeliveryBoxes } from "@/components/home/DeliveryBoxes";
import { FoodPackaging } from "@/components/home/FoodPackaging";
import { HeroImage } from "@/components/home/HeroImage";
import { IndustryLinks } from "@/components/home/IndustryLinks";
import { JsonLd } from "@/components/home/JsonLd";
import { ProcessList } from "@/components/home/ProcessList";
import { ProofStrip } from "@/components/home/ProofStrip";
import { QuoteBand } from "@/components/home/QuoteBand";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Section } from "@/components/ui/primitives";
import { site, telHref } from "@/lib/site";
import Link from "next/link";

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

export const metadata: Metadata = {
  title: { absolute: `${site.name}: delivery boxes and food packaging made to your size` },
  description:
    "Corrugated delivery boxes for online sellers and paper food packaging for restaurants, bakeries and cloud kitchens. Enter your box size, see the flat dieline and request a quote.",
  alternates: { canonical: "/" },
  openGraph: { title: `${site.name}: delivery boxes and food packaging`, url: "/" },
};

export default function HomePage() {
  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    alternateName: site.shortName,
    url: site.url,
    logo: `${site.url}/icon.svg`,
    description: site.description,
    ...(site.email ? { email: site.email } : {}),
    ...(site.phone ? { telephone: site.phone } : {}),
    ...(site.address ? { address: site.address } : {}),
  };

  return (
    <>
      <JsonLd data={organization} />

      <section aria-labelledby="hero-title" className="pb-12 pt-8 lg:pb-20 lg:pt-14">
        <Container className="grid gap-8 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:gap-y-0">
          <div className="space-y-5 lg:col-span-5 lg:row-start-1 lg:pb-8">
            <h1 id="hero-title" style={stagger(0)} className="enter font-display text-[clamp(1.95rem,1.1rem+3.2vw,3.75rem)] leading-[1.02] [overflow-wrap:anywhere]">
              Delivery boxes and food packaging, made to your size.
            </h1>
            <p style={stagger(1)} className="enter max-w-[44ch] text-lg text-slate">
              Corrugated boxes for online sellers, and paper bowls, trays, cups and boxes for restaurants, bakeries and cloud kitchens. Send us the size you need and we quote.
            </p>
          </div>

          <div className="lg:col-span-7 lg:col-start-6 lg:row-span-3 lg:row-start-1">
            <HeroImage />
          </div>

          <div style={stagger(2)} className="enter space-y-4 lg:col-span-5 lg:row-start-2 lg:self-start">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/quote" size="lg">
                Request a quote
              </ButtonLink>
              {site.phone ? (
                <a href={telHref(site.phone)} className="link inline-flex min-h-11 items-center">
                  Call {site.phone}
                </a>
              ) : null}
            </div>
            {site.replyPromise ? <p className="text-sm text-slate">We reply {site.replyPromise}.</p> : null}
            <nav aria-label="Browse the range" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.9375rem]">
              <span className="text-slate">Or browse:</span>
              <a href="#delivery-boxes" className="link inline-flex min-h-11 items-center">
                Delivery boxes
              </a>
              <a href="#food-packaging" className="link inline-flex min-h-11 items-center">
                Food packaging
              </a>
            </nav>
          </div>
        </Container>
      </section>

      <section aria-labelledby="proof-title" className="border-y border-rule py-10 lg:py-14">
        <Container>
          <h2 id="proof-title" className="sr-only">
            What we make and how
          </h2>
          <ProofStrip />
        </Container>
      </section>

      <DeliveryBoxes />

      <FoodPackaging />

      <Section aria-labelledby="products-title">
        <Container>
          <Reveal className="mb-8 max-w-[60ch] space-y-2 lg:mb-12">
            <h2 id="products-title" className="font-heading text-h2">
              All packaging by what you need to pack
            </h2>
            <p className="text-slate">Six categories, from drinks and food to dispatch and display.</p>
          </Reveal>
          <CategoryTiles />
        </Container>
      </Section>

      <Section aria-labelledby="process-title" className="bg-flute">
        <Container>
          <Reveal className="mb-10 max-w-[60ch] space-y-2 lg:mb-14">
            <h2 id="process-title" className="font-heading text-h2">
              How ordering works
            </h2>
            <p className="text-slate">
              Five steps from your first message to the delivery.{" "}
              <Link href="/how-we-work" className="link">
                See each step in detail
              </Link>
            </p>
          </Reveal>
          <ProcessList reveal />
        </Container>
      </Section>

      <Section aria-labelledby="industries-title">
        <Container>
          <Reveal className="mb-8 max-w-[60ch] space-y-2 lg:mb-10">
            <h2 id="industries-title" className="font-heading text-h2">
              Packaging for your industry
            </h2>
            <p className="text-slate">What each industry usually needs in a box, and where to find it.</p>
          </Reveal>
          <IndustryLinks />
        </Container>
      </Section>

      <QuoteBand />
    </>
  );
}
