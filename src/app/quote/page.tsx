import type { Metadata } from "next";
import { Check, ChevronDown, Clock, MessageCircle, Phone, Ruler } from "lucide-react";
import { QuoteForm } from "@/components/quote/QuoteForm";
import type { PickerProduct } from "@/components/quote/items";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";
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

  const assurances = [
    { Icon: Check, text: "Free quote, nothing to pay now" },
    { Icon: Clock, text: site.replyPromise ? `We reply ${site.replyPromise}` : "We reply with a quote or questions" },
    { Icon: Ruler, text: "Made to your size and print" },
  ];

  return (
    <>
      <div className="border-b border-rule bg-flute">
        <Container className="py-6 lg:py-10">
          <h1 className="font-heading text-h1">Request a quote</h1>
          <p className="mt-2 max-w-[60ch] text-lg text-slate">
            Tell us what you need to pack. It takes about two minutes, and you can leave and come back: we save your draft.
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[0.9375rem] font-medium">
            {assurances.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-ok text-white">
                  <Icon className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </Container>
      </div>

      <div className="py-6 lg:py-10">
        <Container>
          <QuoteForm products={products} prefill={prefill}>
            <div className="hidden space-y-4 lg:block">
              <QuoteInfo id="quote-info" />
            </div>
            <details className="group rounded-card border border-rule bg-board lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
                Tips before you start
                <ChevronDown
                  aria-hidden
                  className="h-5 w-5 shrink-0 transition-transform duration-200 ease-out-strong group-open:rotate-180"
                />
              </summary>
              <div className="space-y-4 border-t border-rule bg-bone/60 p-4">
                <QuoteInfo id="quote-info-m" />
              </div>
            </details>
          </QuoteForm>
        </Container>
      </div>
    </>
  );
}

/** Guidance shown beside the form on desktop and in a collapsed panel on phones (so the form stays near the top). */
function QuoteInfo({ id }: { id: string }) {
  const next = [
    "We check your sizes, board, print and quantities.",
    site.replyPromise
      ? `We reply ${site.replyPromise}, with a quote or with questions if something is unclear.`
      : "We reply with a quote, or with questions if something is unclear.",
    "You decide. You don\u2019t pay anything on this page.",
  ];
  const card = "rounded-card border border-rule bg-board p-4";
  return (
    <>
      <section aria-labelledby={`${id}-next`} className={card}>
        <h2 id={`${id}-next`} className="font-subheading text-lg">
          What happens next
        </h2>
        <ol className="mt-3 space-y-3">
          {next.map((line, i) => (
            <li key={line} className="flex items-start gap-3 text-[0.9375rem]">
              <span
                aria-hidden
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-kraft-deep text-sm font-bold tabular-nums text-white"
              >
                {i + 1}
              </span>
              {line}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby={`${id}-helps`} className={card}>
        <h2 id={`${id}-helps`} className="font-subheading text-lg">
          What helps us quote
        </h2>
        <ul className="mt-3 space-y-2.5 text-[0.9375rem]">
          {[
            ["Internal size", "length × width × height of the space inside the box, not the outside."],
            ["Quantity", "for each size, so we can price each one."],
            ["Print", "number of colours and which sides. Add artwork if you have it."],
          ].map(([label, text]) => (
            <li key={label} className="flex items-start gap-2.5">
              <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span>
                <strong className="font-semibold">{label}</strong>: {text}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-control bg-flute px-3 py-2 text-sm text-slate">
          <strong className="font-semibold text-ink">About quantities.</strong> Pack quantities on product pages describe
          how items are packed. They are not minimum order quantities. The minimum depends on the size and the print, and
          we confirm it in our reply.
        </p>
      </section>

      {site.phone || site.whatsapp ? (
        <section aria-labelledby={`${id}-talk`} className={card}>
          <h2 id={`${id}-talk`} className="font-subheading text-lg">
            Prefer to talk?
          </h2>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
            {site.whatsapp ? (
              <a
                href={whatsappHref(site.whatsapp, "Hello, I'd like a quote for packaging.")}
                className={buttonClasses({ variant: "secondary", className: "flex-1" })}
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                WhatsApp us
              </a>
            ) : null}
            {site.phone ? (
              <a href={telHref(site.phone)} className={buttonClasses({ variant: "secondary", className: "flex-1" })}>
                <Phone aria-hidden className="h-4 w-4" />
                Call {site.phone}
              </a>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
