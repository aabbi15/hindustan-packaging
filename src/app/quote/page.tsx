import type { Metadata } from "next";
import { ChevronDown, MessageCircle, Phone } from "lucide-react";
import { QuoteForm } from "@/components/quote/QuoteForm";
import type { PickerProduct } from "@/components/quote/items";
import { Container, PageHeader, Section } from "@/components/ui/primitives";
import { getAllProducts, getCategoryById, getCategoryTree } from "@/lib/catalogue";
import { catalogueItemKey, type CatalogueEnquiryItem } from "@/lib/enquiry";
import { site, telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Request a quote",
  description:
    "Tell us what you need to pack: product or box size, quantity, print and delivery PIN code. We review it and reply with a quote or questions.",
  alternates: { canonical: "/quote" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function QuotePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  // Lightweight list for the picker: no supplier data ever reaches the client.
  const order = new Map(getCategoryTree().map((c, i) => [c.category_id, i]));
  const products: PickerProduct[] = getAllProducts()
    .toSorted(
      (a, b) =>
        (order.get(a.category.category_id) ?? 99) - (order.get(b.category.category_id) ?? 99) ||
        a.product_name.localeCompare(b.product_name),
    )
    .map((p) => ({
    productId: p.product_id,
    productName: p.product_name,
    productSlug: p.slug,
    group: getCategoryById(p.category.category_id)?.name ?? "Other",
    variants: p.variants
      .filter((v) => v.is_active)
      .map((v) => ({ variantId: v.variant_id, variantName: v.variant_name })),
  }));

  // ?product=<productId or slug>&variant=<variantId>&qty=<n>, validated against the catalogue.
  let prefill: CatalogueEnquiryItem | null = null;
  const productId = first(params.product);
  const product = productId
    ? products.find((p) => p.productId === productId || p.productSlug === productId)
    : undefined;
  if (product) {
    const variantId = first(params.variant);
    const variant = variantId ? product.variants.find((v) => v.variantId === variantId) : undefined;
    const qty = Number(first(params.qty));
    prefill = {
      kind: "catalogue",
      key: catalogueItemKey(product.productId, variant?.variantId ?? null),
      productId: product.productId,
      productName: product.productName,
      productSlug: product.productSlug,
      variantId: variant?.variantId ?? null,
      variantName: variant?.variantName ?? null,
      quantity: Number.isSafeInteger(qty) && qty > 0 && qty <= 100_000_000 ? qty : null,
    };
  }

  return (
    <Section className="py-8 lg:py-16">
      <Container>
        <PageHeader
          title="Request a quote"
          intro="Tell us what you need to pack. We review it and reply with a quote, or with questions if we need more detail."
          className="mb-8 lg:mb-12"
        />
        <QuoteForm products={products} prefill={prefill}>
          <div className="hidden space-y-6 lg:block">
            <QuoteInfo id="quote-info" />
          </div>
          <details className="group rounded-card border border-rule bg-board lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-subheading text-lg [&::-webkit-details-marker]:hidden">
              Before you start
              <ChevronDown
                aria-hidden
                className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-180"
              />
            </summary>
            <div className="space-y-6 border-t border-rule p-4">
              <QuoteInfo id="quote-info-m" />
            </div>
          </details>
        </QuoteForm>
      </Container>
    </Section>
  );
}

/** Guidance shown beside the form on desktop and in a collapsed panel on phones (so the form stays near the top). */
function QuoteInfo({ id }: { id: string }) {
  return (
    <>
    <section aria-labelledby={`${id}-next`} className="space-y-3">
      <h2 id={`${id}-next`} className="font-subheading text-h3">
        What happens next
      </h2>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Our team checks your sizes, board, print and quantities.</li>
        <li>
          {site.replyPromise ? (
            <>
              We reply <strong className="font-semibold">{site.replyPromise}</strong>, with a quote or with
              questions if something is unclear.
            </>
          ) : (
            "We reply with a quote, or with questions if something is unclear."
          )}
        </li>
        <li>You don&rsquo;t pay anything on this page.</li>
      </ul>
    </section>

    <section aria-labelledby={`${id}-helps`} className="space-y-3">
      <h2 id={`${id}-helps`} className="font-subheading text-h3">
        What helps us quote
      </h2>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          <strong className="font-semibold">Internal dimensions</strong>: length × width × height of the space
          inside the box, not the outside.
        </li>
        <li>
          <strong className="font-semibold">Quantity</strong> for each size, so we can price each one.
        </li>
        <li>
          <strong className="font-semibold">Print</strong>: number of colours and which sides. Add artwork if
          you have it.
        </li>
      </ul>
    </section>

    <section aria-labelledby={`${id}-moq`} className="space-y-2">
      <h2 id={`${id}-moq`} className="font-subheading text-h3">
        About quantities
      </h2>
      <p className="text-slate">
        Pack quantities on product pages describe how items are packed. They are not minimum order quantities.
        The minimum depends on the size and the print, and we confirm it in our reply.
      </p>
    </section>

    {site.phone || site.whatsapp ? (
      <section aria-labelledby={`${id}-talk`} className="space-y-2">
        <h2 id={`${id}-talk`} className="font-subheading text-h3">
          Prefer to talk?
        </h2>
        <ul className="space-y-1">
          {site.whatsapp ? (
            <li>
              <a
                href={whatsappHref(site.whatsapp, "Hello, I'd like a quote for packaging.")}
                className="link inline-flex min-h-11 items-center gap-2"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                Message us on WhatsApp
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
        </ul>
      </section>
    ) : null}
    </>
  );
}
