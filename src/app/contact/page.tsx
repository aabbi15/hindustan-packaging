import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs, Container, PageHeader, Section } from "@/components/ui/primitives";
import { site, telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${site.name}. Send us your requirements and we will reply with a quote.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const rows = [
    site.phone
      ? { key: "phone", icon: Phone, label: "Phone", node: <a href={telHref(site.phone)} className="link">{site.phone}</a> }
      : null,
    site.whatsapp
      ? {
          key: "whatsapp",
          icon: MessageCircle,
          label: "WhatsApp",
          node: (
            <a href={whatsappHref(site.whatsapp, "Hello, I would like a quote.")} className="link" rel="noopener">
              Message us on WhatsApp
            </a>
          ),
        }
      : null,
    site.email
      ? { key: "email", icon: Mail, label: "Email", node: <a href={`mailto:${site.email}`} className="link break-all">{site.email}</a> }
      : null,
    site.address ? { key: "address", icon: MapPin, label: "Address", node: <span>{site.address}</span> } : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null);

  return (
    <Section className="pb-12 pt-8 lg:pb-24 lg:pt-12">
      <Container className="space-y-10">
        <PageHeader
          title="Contact"
          intro={
            rows.length
              ? "Send us your requirements by the quote form, or reach us directly."
              : "Send us your requirements and we'll reply by email or phone."
          }
        >
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
        </PageHeader>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          {rows.length ? (
            <dl className="divide-y divide-rule border-y border-rule lg:col-span-5">
              {rows.map(({ key, icon: Icon, label, node }) => (
                <div key={key} className="flex items-start gap-4 py-4">
                  <Icon aria-hidden className="mt-1 h-5 w-5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-sm text-slate">{label}</dt>
                    <dd className="mt-0.5 min-h-6 text-lg">{node}</dd>
                  </div>
                </div>
              ))}
            </dl>
          ) : null}

          <div className={rows.length ? "lg:col-span-7" : "lg:col-span-8"}>
            <div className="rounded-card border border-rule bg-board p-6 lg:p-8">
              <h2 className="font-heading text-h2">Request a quote</h2>
              <p className="mt-3 max-w-[56ch] text-slate">
                Tell us what you need, how many, and where it is going.
                {site.replyPromise ? ` We reply ${site.replyPromise}.` : " We reply by email or phone."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="/quote" size="lg">
                  Request a quote
                </ButtonLink>
                <ButtonLink href="/custom-packaging" variant="secondary" size="lg">
                  Draw your box
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
