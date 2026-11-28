import type { Metadata } from "next";
import { Mail, MessageCircle, Phone } from "lucide-react";
import type { CSSProperties } from "react";
import { ClearOnSuccess } from "@/components/quote/ClearOnSuccess";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Section } from "@/components/ui/primitives";
import { site, telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Quote request sent",
  robots: { index: false, follow: false },
};

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

const REF_RE = /^HP-\d{6}-[A-Z0-9]{4}$/;

export default async function QuoteThanksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { ref: rawRef } = await searchParams;
  const candidate = Array.isArray(rawRef) ? rawRef[0] : rawRef;
  const ref = candidate && REF_RE.test(candidate) ? candidate : null;

  return (
    <Section className="py-10 lg:py-20">
      <ClearOnSuccess />
      <Container>
        <div className="max-w-2xl space-y-10">
          <header style={stagger(0)} className="enter space-y-4">
            <h1 className="font-heading text-h1">Quote request sent</h1>
            <p className="max-w-[68ch] text-lg text-slate">
              {site.replyPromise
                ? `We have your details and will reply ${site.replyPromise}, with a quote or with questions.`
                : "We have your details and will reply with a quote, or with questions if we need more detail."}
            </p>
          </header>

          {ref ? (
            <div style={stagger(1)} className="enter rounded-card border border-rule bg-board p-5">
              <p className="text-sm text-slate">Your reference</p>
              <p className="mt-1 font-display text-3xl tabular-nums break-all" translate="no">
                {ref}
              </p>
              <p className="mt-2 text-sm text-slate">Quote this if you call, email or message us about this request.</p>
            </div>
          ) : (
            <p style={stagger(1)} className="enter rounded-card border border-rule bg-board p-5 text-slate">
              We couldn&rsquo;t read a reference number from this link. If you just sent a request, it has reached
              us. Contact us if you want to check.
            </p>
          )}

          <section aria-labelledby="thanks-next" style={stagger(2)} className="enter space-y-3">
            <h2 id="thanks-next" className="font-subheading text-h3">
              What happens next
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Our team checks your sizes, board, print and quantities.</li>
              <li>We reply to the email and phone number you gave us.</li>
              <li>If we need more detail, such as artwork or a different quantity, we&rsquo;ll ask in that reply.</li>
            </ul>
          </section>

          {site.whatsapp || site.phone || site.email ? (
            <section aria-labelledby="thanks-contact" style={stagger(3)} className="enter space-y-2">
              <h2 id="thanks-contact" className="font-subheading text-h3">
                Need to add something?
              </h2>
              <ul className="space-y-1">
                {site.whatsapp ? (
                  <li>
                    <a
                      href={whatsappHref(site.whatsapp, ref ? `Hello, about my quote request ${ref}.` : undefined)}
                      className="link inline-flex min-h-11 items-center gap-2"
                    >
                      <MessageCircle aria-hidden className="h-4 w-4" />
                      WhatsApp us
                    </a>
                  </li>
                ) : null}
                {site.phone ? (
                  <li>
                    <a href={telHref(site.phone)} className="link inline-flex min-h-11 items-center gap-2">
                      <Phone aria-hidden className="h-4 w-4" />
                      Call {site.phone}
                    </a>
                  </li>
                ) : null}
                {site.email ? (
                  <li>
                    <a
                      href={`mailto:${site.email}${ref ? `?subject=${encodeURIComponent(`Quote request ${ref}`)}` : ""}`}
                      className="link inline-flex min-h-11 items-center gap-2"
                    >
                      <Mail aria-hidden className="h-4 w-4" />
                      {site.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            </section>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/products" variant="secondary" size="lg">
              Browse products
            </ButtonLink>
            <ButtonLink href="/" variant="ghost" size="lg" className="underline">
              Back to home
            </ButtonLink>
          </div>
        </div>
      </Container>
    </Section>
  );
}
