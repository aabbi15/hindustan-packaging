import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Section } from "@/components/ui/primitives";
import { getCategoryTree, subcategoryHref } from "@/lib/catalogue";
import { HomePhoto, type HomePhotoKey } from "./HomePhoto";

/**
 * Delivery boxes for online sellers. Everything listed here maps to a real catalogue family or a stated
 * capability (custom size, 3–11 ply, flexo/offset print with logo, barcode and QR, partitions and inserts).
 * Marketplace names are used only to say who the sellers ship through; no partnership or approval is claimed.
 */
const OFFERS: Array<{ title: string; body: string; href: string; art: HomePhotoKey }> = [
  {
    title: "Mailer boxes",
    body: "Fold-lock corrugated mailers for apparel, accessories and small items. Some styles assemble without glue or tape.",
    href: "/product/corrugated-mailer-box",
    art: "mailer-boxes",
  },
  {
    title: "Shipping cartons",
    body: "Regular slotted cartons and other standard styles, made to your product size.",
    href: "/product/corrugated-shipping-box",
    art: "shipping-cartons",
  },
  {
    title: "Printed boxes",
    body: "Your logo, colours, barcode or QR code, printed by flexographic or offset methods.",
    href: "/product/printed-corrugated-box",
    art: "printed-boxes",
  },
];

export function DeliveryBoxes() {
  const shipping = getCategoryTree().find((c) => c.slug === "shipping-corrugated-boxes");
  const ecommerce = shipping?.children.find((s) => s.slug === "ecommerce-courier-boxes");
  const partitions = getCategoryTree()
    .flatMap((c) => c.children.map((s) => ({ c, s })))
    .find(({ s }) => s.slug === "partitions-inserts");

  return (
    <Section id="delivery-boxes" aria-labelledby="delivery-title">
      <Container>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="space-y-5 lg:col-span-5">
            <h2 id="delivery-title" className="font-heading text-h2">
              Delivery boxes for online sellers
            </h2>
            <p className="max-w-[52ch] text-lg text-slate">
              If you ship through Amazon, Flipkart, Myntra or another marketplace, you need a box that fits the product
              snugly and survives the courier. We make corrugated boxes to your product size, from a single style to
              repeat orders.
            </p>
            <ul className="space-y-2 text-[0.9375rem]">
              <li className="border-l-[1.5px] border-ink pl-3">
                <span className="font-semibold">Any size.</span> Give us the inside length, width and height.
              </li>
              <li className="border-l-[1.5px] border-ink pl-3">
                <span className="font-semibold">3 to 11 ply.</span> Choose the board strength for the weight you ship.
              </li>
              <li className="border-l-[1.5px] border-ink pl-3">
                <span className="font-semibold">Marketplace guidelines.</span> Send us the packaging guidelines you
                need to meet and we work to them.
              </li>
              {partitions ? (
                <li className="border-l-[1.5px] border-ink pl-3">
                  <span className="font-semibold">Protection inside.</span>{" "}
                  <Link href={subcategoryHref(partitions.c, partitions.s)} className="link">
                    Partitions and inserts
                  </Link>{" "}
                  for fragile or multi-item orders.
                </li>
              ) : null}
            </ul>
            <div className="flex flex-wrap gap-3 pt-1">
              <ButtonLink href="/custom-packaging" size="lg">
                Draw your box
              </ButtonLink>
              {shipping && ecommerce ? (
                <ButtonLink href={subcategoryHref(shipping, ecommerce)} variant="secondary" size="lg">
                  E-commerce boxes
                </ButtonLink>
              ) : null}
            </div>
          </Reveal>

          <Reveal as="ul" mode="stagger" className="grid gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-3">
            {OFFERS.map((o) => (
              <li key={o.title} className="zoom-group flex flex-col overflow-hidden rounded-card border border-rule bg-board">
                <HomePhoto photo={o.art} sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 92vw" />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="font-subheading text-lg">
                    <Link href={o.href} className="link">
                      {o.title}
                    </Link>
                  </h3>
                  <p className="text-[0.9375rem] text-slate">{o.body}</p>
                </div>
              </li>
            ))}
            <li className="text-sm text-slate sm:col-span-3">
              Amazon, Flipkart and Myntra are trademarks of their owners. We name them only to say where our customers
              sell. We are not affiliated with them.
            </li>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
