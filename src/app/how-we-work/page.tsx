import type { Metadata } from "next";
import Link from "next/link";
import { ProcessList } from "@/components/home/ProcessList";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "How ordering works",
  description:
    "From enquiry to dispatch: how we take a box or packaging order from your first message through sample, approval, production and delivery. Includes how to prepare artwork.",
  alternates: { canonical: "/how-we-work" },
};

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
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

export default function HowWeWorkPage() {
  return (
    <>
      <Section className="pb-6 pt-8 lg:pb-10 lg:pt-12">
        <Container>
          <PageHeader
            title="How ordering works"
            intro="Five steps take an order from your first message to delivery. You approve the size, the board and the print before anything is made."
          >
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "How ordering works" }]} />
          </PageHeader>
        </Container>
      </Section>

      <Container className="pb-4 lg:pb-8">
        <ProcessList detailed className="max-w-3xl" />
      </Container>

      <Container className="pb-12 pt-10 lg:pb-24 lg:pt-14">
        <Block id="artwork" title="Preparing artwork and the dieline">
          <p>
            For a printed box, we start from the size. Once the inside length, width and height are agreed, we draw the dieline, which is the flat drawing of the box with its cut and fold lines. Your artwork goes on that dieline.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Send artwork as a vector file, such as PDF or AI, where you can. Convert text to outlines or include the fonts.</li>
            <li>Keep text and logos inside the panels and away from fold lines and cut lines.</li>
            <li>Tell us how many colours you want, and send exact colour references if a brand colour must match.</li>
            <li>Keep barcodes and QR codes at their original size on a plain background so they scan.</li>
            <li>Fine detail and images print better with offset than with flexographic printing. Tell us what your artwork needs.</li>
          </ul>
          <p>
            Not sure what to send? Start with{" "}
            <Link href="/custom-packaging" className="link">
              the box size tool
            </Link>{" "}
            and add your artwork details in the quote request.
          </p>
        </Block>

        <Block id="samples" title="Samples">
          <p>A sample lets you check the size, the board and the print on a real carton before you commit to a full order.</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Ask for a plain sample to check fit, or a sample with your artwork to check the print.</li>
            <li>Check the sample against your product, not just against the drawing.</li>
            <li>If the size or print needs to change, tell us and we update the sample before production.</li>
          </ul>
          <p>We confirm the cost and time for a sample in your quote.{site.replyPromise ? ` We reply ${site.replyPromise}.` : ""}</p>
          <div className="pt-2">
            <ButtonLink href="/quote">Request a quote</ButtonLink>
          </div>
        </Block>
      </Container>
    </>
  );
}
