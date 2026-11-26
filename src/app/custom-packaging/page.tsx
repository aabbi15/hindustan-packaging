import type { Metadata } from "next";
import Link from "next/link";
import { DielineBuilder, MeasureDiagram, styleFromSlug } from "@/components/dieline";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Custom corrugated boxes made to your size",
  description:
    "Enter the inside length, width and height, choose a box style and ply, and see the flat dieline drawn to scale. Send the size straight into a quote request.",
  alternates: { canonical: "/custom-packaging" },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function Guide({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-rule py-10 lg:py-14">
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <h2 id={`${id}-title`} className="font-heading text-h2 lg:col-span-4">
          {title}
        </h2>
        <div className="space-y-4 lg:col-span-8 [&_p]:max-w-[68ch]">{children}</div>
      </div>
    </section>
  );
}

export default async function CustomPackagingPage({ searchParams }: { searchParams: SearchParams }) {
  const { style } = await searchParams;
  const initialStyle = styleFromSlug(style);

  return (
    <>
      <Section className="pb-8 pt-8 lg:pb-12 lg:pt-12">
        <Container className="space-y-8">
          <PageHeader
            title="Custom boxes, drawn to your size"
            intro="Enter the inside size of the box you need. The flat dieline redraws as you type, and the same size goes into your quote request."
          >
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Custom boxes" }]} />
          </PageHeader>
          <DielineBuilder key={initialStyle} initialStyle={initialStyle} />
        </Container>
      </Section>

      <Container className="pb-12 lg:pb-24">
        <Guide id="measure" title="How to measure the inside of a box">
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div className="border border-rule bg-board p-4">
              <MeasureDiagram className="block h-auto w-full" />
            </div>
            <ol className="list-decimal space-y-3 pl-5 marker:font-semibold">
              <li>Measure the inside of the box, not the outside. Board thickness takes space away from what your product can use.</li>
              <li>
                Length (L) is the longest side of the opening. Width (W) is the shorter side. Height (H) is from the inside floor to the top of the sides.
              </li>
              <li>Add room for anything else that goes in the box, such as padding, partitions or a sleeve.</li>
              <li>
                Need a specific outside size, for a shelf or pallet? Say so in your quote request and we will work back to the inside size.
              </li>
            </ol>
          </div>
        </Guide>

        <Guide id="ply-and-flute" title="Ply and flute, in plain words">
          <p>
            Corrugated board is made of flat paper liners with wavy paper, the flute, glued between them. The number of plies is the number of paper layers in the board.
          </p>
          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              { term: "3-ply", text: "Two liners with one fluted layer between them." },
              { term: "5-ply", text: "Three liners with two fluted layers. Thicker and stiffer than 3-ply." },
              { term: "7-ply", text: "Four liners with three fluted layers. The thickest of the three." },
            ].map((p) => (
              <div key={p.term} className="rounded-card border border-rule bg-board p-4">
                <dt className="font-subheading text-lg">{p.term}</dt>
                <dd className="mt-1 text-[0.9375rem] text-slate">{p.text}</dd>
              </div>
            ))}
          </dl>
          <p>
            Flute letters such as B, C and E describe the height and spacing of the waves. Finer flutes give a flatter face for printing. Coarser flutes give more cushioning.
          </p>
          <p>
            More plies usually suit heavier products or taller stacks. If you are not sure which to pick, leave ply blank and tell us what the box will carry and how it will be stacked. We confirm ply and flute when we quote.
          </p>
        </Guide>

        <Guide id="printing" title="Printing options">
          <ul className="list-disc space-y-2 pl-5">
            <li>Plain boxes with no printing.</li>
            <li>Flexographic printing in one or more colours, for logos, handling marks, barcodes and QR codes.</li>
            <li>Offset printing, which suits finer artwork and images.</li>
          </ul>
          <p>
            Send artwork after you have a size. We draw the dieline for your box, and your artwork goes on that.{" "}
            <Link href="/how-we-work#artwork" className="link">
              How to prepare artwork
            </Link>
          </p>
        </Guide>

        <Guide id="moq-and-price" title="What affects MOQ and price">
          <p>The minimum order and the price per box depend on the same few things:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Size. A larger box uses more board.</li>
            <li>Board. Ply, flute and paper grade all change the cost of the sheet.</li>
            <li>Printing. Number of colours, print plates and press setup.</li>
            <li>Box style. Standard styles such as RSC are simpler to make than die-cut shapes, which need a cutting die.</li>
            <li>Quantity. Setup costs are spread over the run, so larger runs usually cost less per box.</li>
          </ul>
          <p>
            Send the size and the quantity you have in mind, and we will tell you what applies to your order.
            {site.replyPromise ? ` We reply ${site.replyPromise}.` : ""}
          </p>
          <div className="pt-2">
            <ButtonLink href="/quote" variant="secondary">
              Request a quote
            </ButtonLink>
          </div>
        </Guide>
      </Container>
    </>
  );
}
