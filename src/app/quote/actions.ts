"use server";

import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getProductById } from "@/lib/catalogue";
import {
  ARTWORK_MAX_BYTES,
  EMPTY_VALUES,
  MAX_DIMENSION,
  MAX_ITEMS,
  normalizeGstin,
  normalizePhone,
  validateArtwork,
  validateQuantity,
  validateValues,
  type QuoteActionState,
  type QuoteValues,
} from "@/components/quote/validation";

// ---------------------------------------------------------------------------
// Rate limit: in-memory, per server instance. Good enough to slow down a script; swap for a shared store
// (Redis, your platform's limiter) if you run several instances.
// ---------------------------------------------------------------------------
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

function clientIp(h: Headers): string {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || "unknown";
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function istNow() {
  return new Date(Date.now() + IST_OFFSET_MS);
}

function makeReference(): string {
  const d = istNow();
  const yy = String(d.getUTCFullYear()).slice(2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  // No 0/O/1/I so a reference read over the phone isn't ambiguous.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += alphabet[randomInt(alphabet.length)];
  return `HP-${yy}${mm}${dd}-${suffix}`;
}

function text(formData: FormData, key: string, max = 5000): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.slice(0, max).trim() : "";
}

type PayloadItem =
  | {
      kind: "catalogue";
      productId: string;
      productName: string;
      variantId: string | null;
      variantName: string | null;
      quantity: number;
    }
  | {
      kind: "custom_box";
      style: string;
      length: number | null;
      width: number | null;
      height: number | null;
      unit: "mm" | "cm" | "inch";
      ply: 3 | 5 | 7 | null;
      printing: string | null;
      quantity: number;
    };

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function dim(v: unknown): number | null {
  const n = num(v);
  return n !== null && n > 0 && n <= MAX_DIMENSION ? n : null;
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "";
}

/** Never trusts names or shapes from the client: catalogue items are looked up by id, custom boxes are clamped. */
function parseItems(raw: string, errors: Record<string, string>): PayloadItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    errors.items = "Add at least one product or custom box so we know what to quote.";
    return [];
  }
  if (parsed.length > MAX_ITEMS) {
    errors.items = `Your list has more than ${MAX_ITEMS} items. Send the first ${MAX_ITEMS} now and mention the rest in the message.`;
    return [];
  }

  const items: PayloadItem[] = [];
  for (const entry of parsed as Record<string, unknown>[]) {
    if (!entry || typeof entry !== "object") {
      errors.items = "Something in your list couldn\u2019t be read. Remove it and add it again.";
      continue;
    }
    const key = str(entry.key, 120);
    const quantityError = validateQuantity(num(entry.quantity));
    if (quantityError) errors[`qty:${key}`] = quantityError;
    const quantity = num(entry.quantity) ?? 0;

    if (entry.kind === "catalogue") {
      const product = getProductById(str(entry.productId, 80));
      if (!product) {
        errors.items = "One of the products in your list is no longer available. Remove it and add it again.";
        continue;
      }
      const variantId = str(entry.variantId, 80) || null;
      const variant = variantId ? product.variants.find((v) => v.variant_id === variantId && v.is_active) : null;
      if (variantId && !variant) {
        errors.items = `We couldn\u2019t find that size for ${product.product_name}. Remove it and add it again.`;
        continue;
      }
      items.push({
        kind: "catalogue",
        productId: product.product_id,
        productName: product.product_name,
        variantId: variant?.variant_id ?? null,
        variantName: variant?.variant_name ?? null,
        quantity,
      });
    } else if (entry.kind === "custom_box") {
      const unit = entry.unit === "cm" || entry.unit === "inch" ? entry.unit : entry.unit === "mm" ? "mm" : null;
      if (!unit) {
        errors.items = "One of your custom boxes has no unit. Remove it and add it again.";
        continue;
      }
      const ply = entry.ply === 3 || entry.ply === 5 || entry.ply === 7 ? entry.ply : null;
      items.push({
        kind: "custom_box",
        style: str(entry.style, 60) || "Other",
        length: dim(entry.length),
        width: dim(entry.width),
        height: dim(entry.height),
        unit,
        ply,
        printing: str(entry.printing, 60) || null,
        quantity,
      });
    } else {
      errors.items = "Something in your list couldn\u2019t be read. Remove it and add it again.";
    }
  }
  return items;
}

const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  ".pdf": (b) => starts(b, [0x25, 0x50, 0x44, 0x46]),
  // Illustrator files are PDF- or PostScript-based.
  ".ai": (b) => starts(b, [0x25, 0x50, 0x44, 0x46]) || starts(b, [0x25, 0x21]),
  ".eps": (b) => starts(b, [0x25, 0x21]) || starts(b, [0xc5, 0xd0, 0xd3, 0xc6]),
  ".png": (b) => starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  ".jpg": (b) => starts(b, [0xff, 0xd8, 0xff]),
  ".jpeg": (b) => starts(b, [0xff, 0xd8, 0xff]),
};

function starts(bytes: Uint8Array, sig: number[]) {
  return sig.every((byte, i) => bytes[i] === byte);
}

function safeFilename(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "artwork";
  return base.replace(/[^\w.\- ]+/g, "_").slice(-80) || "artwork";
}

type Artwork = { filename: string; contentType: string; size: number; contentBase64: string };

async function readArtwork(file: File, errors: Record<string, string>): Promise<Artwork | null> {
  const typeError = validateArtwork(file);
  if (typeError) {
    errors.artwork = typeError;
    return null;
  }
  const ext = `.${file.name.toLowerCase().split(".").pop()}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > ARTWORK_MAX_BYTES || !MAGIC[ext]?.(buffer.subarray(0, 8))) {
    errors.artwork = "That file doesn\u2019t look like a real PDF, AI, EPS, PNG or JPG. Export it again and retry.";
    return null;
  }
  return {
    filename: safeFilename(file.name),
    contentType: file.type || "application/octet-stream",
    size: buffer.length,
    contentBase64: buffer.toString("base64"),
  };
}

async function deliver(payload: Record<string, unknown>, artwork: Artwork | null) {
  const url = process.env.QUOTE_WEBHOOK_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production") {
      // Fail loudly instead of silently dropping a lead.
      console.error("[quote] QUOTE_WEBHOOK_URL is not set; quote request was not delivered.", payload.reference);
      throw new Error("QUOTE_WEBHOOK_URL is not configured");
    }
    const artworkMeta = artwork
      ? { filename: artwork.filename, contentType: artwork.contentType, size: artwork.size }
      : null;
    console.log(
      "[quote] New quote request (QUOTE_WEBHOOK_URL not set, logging only)\n" +
        JSON.stringify({ ...payload, artwork: artworkMeta }, null, 2),
    );
    return;
  }

  const secret = process.env.QUOTE_WEBHOOK_SECRET;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(secret ? { "x-webhook-secret": secret } : {}),
    },
    body: JSON.stringify({ ...payload, artwork }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
}

// ---------------------------------------------------------------------------
// Server Action
// ---------------------------------------------------------------------------
export async function submitQuote(_prev: QuoteActionState, formData: FormData): Promise<QuoteActionState> {
  const h = await headers();
  if (rateLimited(clientIp(h))) {
    return {
      ok: false,
      errors: { form: "You\u2019ve sent a lot of requests in a short time. Wait a few minutes and try again." },
    };
  }

  // Honeypot: real visitors never see this field. Pretend it worked so bots don't adapt.
  if (text(formData, "contact_url")) {
    redirect(`/quote/thanks?ref=${makeReference()}`);
  }

  const orderType = text(formData, "orderType");
  const values: QuoteValues = {
    ...EMPTY_VALUES,
    city: text(formData, "city", 200),
    pin: text(formData, "pin", 20),
    requiredBy: text(formData, "requiredBy", 20),
    orderType: orderType === "repeat" ? "repeat" : "one_off",
    name: text(formData, "name", 300),
    company: text(formData, "company", 300),
    email: text(formData, "email", 400),
    phone: text(formData, "phone", 60),
    whatsapp: formData.get("whatsapp") === "on",
    gstin: text(formData, "gstin", 60),
    message: text(formData, "message", 5000),
  };

  const today = istNow();
  const todayUtcMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const errors = validateValues(values, todayUtcMs);

  const items = parseItems(text(formData, "items", 100_000), errors);

  const file = formData.get("artwork");
  let artwork: Artwork | null = null;
  // No file chosen arrives as an empty File, so zero bytes means "no artwork".
  if (file instanceof File && file.size > 0) {
    artwork = await readArtwork(file, errors);
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const reference = makeReference();
  const payload = {
    reference,
    submittedAt: new Date().toISOString(),
    source: "website-quote-form",
    items,
    delivery: {
      city: values.city,
      pin: values.pin,
      requiredBy: values.requiredBy || null,
      orderType: values.orderType,
    },
    contact: {
      name: values.name,
      company: values.company || null,
      email: values.email,
      phone: normalizePhone(values.phone),
      alsoContactOnWhatsApp: values.whatsapp,
      gstin: values.gstin ? normalizeGstin(values.gstin) : null,
    },
    message: values.message || null,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  };

  try {
    await deliver(payload, artwork);
  } catch (error) {
    console.error("[quote] Delivery failed", reference, error);
    return {
      ok: false,
      errors: {
        form: "We couldn\u2019t send your request just now. Your details are still on this page, so try again in a minute. If it keeps failing, contact us directly.",
      },
    };
  }

  redirect(`/quote/thanks?ref=${encodeURIComponent(reference)}`);
}
