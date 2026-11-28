import "server-only";
import nodemailer from "nodemailer";

// ---------------------------------------------------------------------------
// Types shared with src/app/quote/actions.ts
// ---------------------------------------------------------------------------
export type QuoteItem =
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

export type QuotePayload = {
  reference: string;
  submittedAt: string;
  items: QuoteItem[];
  delivery: { city: string; pin: string; requiredBy: string | null; orderType: "one_off" | "repeat" };
  contact: {
    name: string;
    company: string | null;
    email: string;
    phone: string;
    alsoContactOnWhatsApp: boolean;
    gstin: string | null;
  };
  message: string | null;
  userAgent: string | null;
};

export type QuoteArtwork = { filename: string; contentType: string; size: number; contentBase64: string };

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const DEFAULT_RECIPIENTS = ["aabbi15.aa@gmail.com", "abbibobby91@gmail.com", "hindpackauction@gmail.com"];
const ARTWORK_BUCKET = "quote-artwork";
/** Artwork up to this size is attached to the email; larger files are only linked (Gmail caps a message at 25 MB). */
const ATTACH_MAX_BYTES = 10 * 1024 * 1024;
const SIGNED_LINK_SECONDS = 7 * 24 * 60 * 60;

function recipients(): string[] {
  const configured = (process.env.QUOTE_NOTIFY_TO ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_RECIPIENTS;
}

function supabaseConfig() {
  // Accept the project URL with or without a trailing /rest/v1 (the API docs page shows that form).
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/(rest|storage)\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

function smtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  // Google shows App Passwords in groups of four ("abcd efgh ijkl mnop"); the spaces are not part of the password.
  const pass = process.env.SMTP_PASS?.replace(/\s/g, "");
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  const from = process.env.MAIL_FROM?.trim() || `Hindustan Packaging website <${user}>`;
  return { host, port, user, pass, from };
}

// ---------------------------------------------------------------------------
// Supabase (plain REST, so no SDK dependency)
// ---------------------------------------------------------------------------
type Supabase = NonNullable<ReturnType<typeof supabaseConfig>>;

function authHeaders(sb: Supabase): Record<string, string> {
  // New-style keys (sb_secret_...) are not JWTs and go in `apikey` only. Legacy JWT keys also need the Bearer header.
  return sb.key.startsWith("eyJ") ? { apikey: sb.key, authorization: `Bearer ${sb.key}` } : { apikey: sb.key };
}

async function failure(res: Response, what: string): Promise<Error> {
  const body = await res.text().catch(() => "");
  return new Error(`${what} failed: ${res.status} ${body.slice(0, 300)}`);
}

async function uploadArtwork(sb: Supabase, reference: string, artwork: QuoteArtwork): Promise<string> {
  const path = `${reference}/${artwork.filename}`;
  const res = await fetch(`${sb.url}/storage/v1/object/${ARTWORK_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "POST",
    headers: {
      ...authHeaders(sb),
      "content-type": artwork.contentType,
      "x-upsert": "false",
    },
    body: Buffer.from(artwork.contentBase64, "base64"),
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Artwork upload");
  return path;
}

async function signedArtworkUrl(sb: Supabase, path: string): Promise<string | null> {
  const res = await fetch(
    `${sb.url}/storage/v1/object/sign/${ARTWORK_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`,
    {
      method: "POST",
      headers: { ...authHeaders(sb), "content-type": "application/json" },
      body: JSON.stringify({ expiresIn: SIGNED_LINK_SECONDS }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { signedURL?: string } | null;
  if (!data?.signedURL) return null;
  return `${sb.url}/storage/v1${data.signedURL.startsWith("/") ? "" : "/"}${data.signedURL}`;
}

async function insertRow(
  sb: Supabase,
  payload: QuotePayload,
  artwork: { path: string; name: string; size: number } | null,
) {
  const res = await fetch(`${sb.url}/rest/v1/quote_requests`, {
    method: "POST",
    headers: { ...authHeaders(sb), "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({
      reference: payload.reference,
      created_at: payload.submittedAt,
      name: payload.contact.name,
      company: payload.contact.company,
      email: payload.contact.email,
      phone: payload.contact.phone,
      whatsapp_ok: payload.contact.alsoContactOnWhatsApp,
      gstin: payload.contact.gstin,
      city: payload.delivery.city,
      pin: payload.delivery.pin,
      required_by: payload.delivery.requiredBy,
      order_type: payload.delivery.orderType,
      items: payload.items,
      message: payload.message,
      artwork_path: artwork?.path ?? null,
      artwork_name: artwork?.name ?? null,
      artwork_size: artwork?.size ?? null,
      user_agent: payload.userAgent,
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Supabase insert");
}

async function markEmailed(sb: Supabase, reference: string) {
  await fetch(`${sb.url}/rest/v1/quote_requests?reference=eq.${encodeURIComponent(reference)}`, {
    method: "PATCH",
    headers: { ...authHeaders(sb), "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ emailed_at: new Date().toISOString() }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
}

// ---------------------------------------------------------------------------
// Email
// ---------------------------------------------------------------------------
function esc(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function describeItem(item: QuoteItem): string {
  const qty = item.quantity.toLocaleString("en-IN");
  if (item.kind === "catalogue") {
    return `${item.productName}${item.variantName ? ` (${item.variantName})` : ""} x ${qty}`;
  }
  const size = [item.length, item.width, item.height].every((n) => n !== null)
    ? `${item.length} x ${item.width} x ${item.height} ${item.unit}`
    : "size not given";
  const extras = [item.ply ? `${item.ply}-ply` : null, item.printing].filter(Boolean).join(", ");
  return `Custom box: ${item.style}, ${size}${extras ? `, ${extras}` : ""} x ${qty}`;
}

function buildEmail(payload: QuotePayload, artworkNote: string | null, artworkLink: string | null) {
  const { contact, delivery } = payload;
  const lines: [string, string][] = [
    ["Reference", payload.reference],
    ["Name", contact.name],
    ["Company", contact.company ?? "-"],
    ["Email", contact.email],
    ["Phone", `${contact.phone}${contact.alsoContactOnWhatsApp ? " (WhatsApp OK)" : ""}`],
    ["GSTIN", contact.gstin ?? "-"],
    ["Deliver to", `${delivery.city} ${delivery.pin}`],
    ["Required by", delivery.requiredBy ?? "-"],
    ["Order type", delivery.orderType === "repeat" ? "Repeat order" : "One-off order"],
  ];
  const itemLines = payload.items.map(describeItem);

  const text = [
    `New quote request ${payload.reference}`,
    "",
    ...lines.map(([k, v]) => `${k}: ${v}`),
    "",
    "Items:",
    ...itemLines.map((l) => `  - ${l}`),
    "",
    `Message: ${payload.message ?? "-"}`,
    artworkNote ? `\nArtwork: ${artworkNote}` : "",
    artworkLink ? `Artwork link (valid 7 days): ${artworkLink}` : "",
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0e0e0e">
<h2 style="margin:0 0 12px">New quote request ${esc(payload.reference)}</h2>
<table cellpadding="4" cellspacing="0" style="border-collapse:collapse">
${lines.map(([k, v]) => `<tr><td style="color:#555;padding-right:16px;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("\n")}
</table>
<h3 style="margin:20px 0 6px">Items</h3>
<ul style="margin:0;padding-left:20px">${itemLines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
<h3 style="margin:20px 0 6px">Message</h3>
<p style="margin:0;white-space:pre-wrap">${esc(payload.message ?? "-")}</p>
${
  artworkNote
    ? `<h3 style="margin:20px 0 6px">Artwork</h3><p style="margin:0">${esc(artworkNote)}${
        artworkLink ? ` <a href="${esc(artworkLink)}">Download (link valid 7 days)</a>` : ""
      }</p>`
    : ""
}
<p style="margin-top:24px;color:#555;font-size:13px">Reply to this email to reach the customer directly.</p>
</div>`;

  return { text, html };
}

async function sendEmail(
  smtp: NonNullable<ReturnType<typeof smtpConfig>>,
  payload: QuotePayload,
  artwork: QuoteArtwork | null,
  artworkNote: string | null,
  artworkLink: string | null,
) {
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  const { text, html } = buildEmail(payload, artworkNote, artworkLink);
  const attach = artwork && artwork.size <= ATTACH_MAX_BYTES;
  await transport.sendMail({
    from: smtp.from,
    to: recipients(),
    replyTo: { name: payload.contact.name.replace(/[\r\n"<>]/g, " "), address: payload.contact.email },
    subject: `New quote request ${payload.reference}: ${payload.contact.name}, ${payload.delivery.city}`.replace(/[\r\n]+/g, " "),
    text,
    html,
    attachments: attach
      ? [{ filename: artwork.filename, content: Buffer.from(artwork.contentBase64, "base64"), contentType: artwork.contentType }]
      : [],
  });
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------
/**
 * Saves the request to Supabase and emails it to the team. Either channel is enough for the visitor to see success
 * (a lead is never lost because one service is down); it throws only when both fail or neither is configured in
 * production.
 */
export async function deliverQuote(payload: QuotePayload, artwork: QuoteArtwork | null): Promise<void> {
  const sb = supabaseConfig();
  const smtp = smtpConfig();

  if (!sb && !smtp) {
    if (process.env.NODE_ENV === "production") {
      console.error("[quote] Neither Supabase nor SMTP is configured; quote was not delivered.", payload.reference);
      throw new Error("Quote delivery is not configured");
    }
    const artworkMeta = artwork ? { filename: artwork.filename, contentType: artwork.contentType, size: artwork.size } : null;
    console.log(
      "[quote] New quote request (Supabase and SMTP not configured, logging only)\n" +
        JSON.stringify({ ...payload, artwork: artworkMeta }, null, 2),
    );
    return;
  }
  if (!sb) console.warn("[quote] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set; quote was not saved to the database.");
  if (!smtp) console.warn("[quote] SMTP_* not set; quote was not emailed.");

  // 1. Artwork first, so the email can link to it and the row can point at it.
  let stored: { path: string; name: string; size: number } | null = null;
  let artworkLink: string | null = null;
  let artworkNote: string | null = null;
  if (artwork) {
    artworkNote = `${artwork.filename} (${(artwork.size / 1024 / 1024).toFixed(1)} MB)`;
    if (sb) {
      try {
        const path = await uploadArtwork(sb, payload.reference, artwork);
        stored = { path, name: artwork.filename, size: artwork.size };
        artworkLink = await signedArtworkUrl(sb, path);
      } catch (error) {
        console.error("[quote] Artwork upload failed", payload.reference, error);
      }
    }
    if (artwork.size > ATTACH_MAX_BYTES) {
      artworkNote += stored ? ", too large to attach, use the link" : ", too large to attach and could not be stored";
    } else {
      artworkNote += ", attached";
    }
  }

  // 2. Database and email in parallel.
  const [db, mail] = await Promise.allSettled([
    sb ? insertRow(sb, payload, stored) : Promise.reject(new Error("not configured")),
    smtp ? sendEmail(smtp, payload, artwork, artworkNote, artworkLink) : Promise.reject(new Error("not configured")),
  ]);

  if (sb && db.status === "rejected") console.error("[quote] Supabase save failed", payload.reference, db.reason);
  if (smtp && mail.status === "rejected") console.error("[quote] Email failed", payload.reference, mail.reason);

  if (db.status === "rejected" && mail.status === "rejected") {
    throw new Error("Both Supabase and email delivery failed");
  }
  if (sb && db.status === "fulfilled" && mail.status === "fulfilled") {
    await markEmailed(sb, payload.reference).catch(() => {});
  }
}
