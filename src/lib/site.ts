// Business details shown across the site. Values left null are hidden in the UI until the client confirms them.
// Phone and email default to the confirmed contacts below; the NEXT_PUBLIC_CONTACT_* env vars override them.
export const site = {
  name: "Hindustan Packaging",
  shortName: "HindPack",
  description:
    "Manufacturer and supplier of corrugated boxes and paper packaging for food service, retail, e-commerce and industry.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "+91 98242 48844",
  whatsapp: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? null,
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hindpackauction@gmail.com",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? null,
  /** e.g. "within one working day". Shown next to every quote CTA once confirmed. */
  replyPromise: process.env.NEXT_PUBLIC_REPLY_PROMISE ?? null,
} as const;

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
