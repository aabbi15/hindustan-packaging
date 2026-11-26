// Shared by the quote form (client) and the Server Action. Pure functions only: no browser or server APIs.

export const ARTWORK_MAX_BYTES = 20 * 1024 * 1024;
export const ARTWORK_EXTENSIONS = [".pdf", ".ai", ".eps", ".png", ".jpg", ".jpeg"] as const;
export const ARTWORK_ACCEPT = ".pdf,.ai,.eps,.png,.jpg,.jpeg";
export const ARTWORK_HELP = "PDF, AI, EPS, PNG or JPG, up to 20\u00a0MB.";

export const MAX_QUANTITY = 100_000_000;
export const MAX_ITEMS = 30;
export const MAX_DIMENSION = 100_000;

export type OrderType = "one_off" | "repeat";

export type QuoteValues = {
  city: string;
  pin: string;
  requiredBy: string;
  orderType: OrderType;
  name: string;
  company: string;
  email: string;
  phone: string;
  whatsapp: boolean;
  gstin: string;
  message: string;
};

export const EMPTY_VALUES: QuoteValues = {
  city: "",
  pin: "",
  requiredBy: "",
  orderType: "one_off",
  name: "",
  company: "",
  email: "",
  phone: "",
  whatsapp: false,
  gstin: "",
  message: "",
};

export type QuoteActionState = {
  ok: boolean;
  /** Keyed by field key (see `fieldKeys`), `items`, `artwork`, `qty:<item key>` or `form`. */
  errors?: Record<string, string>;
};

export const textFieldKeys = [
  "city",
  "pin",
  "requiredBy",
  "orderType",
  "name",
  "company",
  "email",
  "phone",
  "gstin",
  "message",
] as const;
export type TextFieldKey = (typeof textFieldKeys)[number];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
// Loose GSTIN shape: 2 digits (state), 5 letters + 4 digits + 1 letter (PAN), then 3 alphanumerics.
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function normalizePhone(value: string) {
  return value.replace(/[\s\-().]/g, "");
}

export function normalizeGstin(value: string) {
  return value.replace(/\s/g, "").toUpperCase();
}

export function parseQuantity(value: string): number | null {
  const cleaned = value.replace(/[\s,]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) ? n : null;
}

export function parseDecimal(value: string): number | null {
  const cleaned = value.trim().replace(",", ".");
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseDate(value: string): Date | null {
  const m = DATE_RE.exec(value);
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (date.getUTCFullYear() !== Number(y) || date.getUTCMonth() !== Number(mo) - 1 || date.getUTCDate() !== Number(d)) {
    return null;
  }
  return date;
}

/**
 * `todayUtcMs` is midnight UTC of "today" as the caller sees it (client: local date; server: IST date).
 */
export function validateRequiredBy(value: string, todayUtcMs: number): string | null {
  if (!value) return null;
  const date = parseDate(value);
  if (!date) return "Enter the date you need the order by, for example 15 Dec 2026.";
  if (date.getTime() < todayUtcMs) return "Choose today or a later date.";
  if (date.getTime() > todayUtcMs + 2 * 366 * 86_400_000) return "Choose a date within the next two years.";
  return null;
}

export function validateQuantity(quantity: number | null): string | null {
  if (quantity === null) return "Enter a quantity, for example 5000.";
  if (quantity < 1) return "Quantity must be at least 1.";
  if (quantity > MAX_QUANTITY) return "That quantity is higher than we can take online. Tell us in the message instead.";
  return null;
}

export function validateField(key: TextFieldKey, values: QuoteValues, todayUtcMs: number): string | null {
  const v = values[key].trim();
  switch (key) {
    case "city":
      if (!v) return "Enter the city or town we should deliver to.";
      if (v.length > 80) return "Use 80 characters or fewer.";
      return null;
    case "pin":
      if (!v) return "Enter your 6-digit PIN code, for example 400001.";
      if (!PIN_RE.test(v)) return "PIN codes have 6 digits and don\u2019t start with 0, for example 400001.";
      return null;
    case "requiredBy":
      return validateRequiredBy(v, todayUtcMs);
    case "orderType":
      return values.orderType === "one_off" || values.orderType === "repeat" ? null : "Choose one-off or repeat order.";
    case "name":
      if (!v) return "Enter your name.";
      if (v.length > 100) return "Use 100 characters or fewer.";
      return null;
    case "company":
      return v.length > 120 ? "Use 120 characters or fewer." : null;
    case "email":
      if (!v) return "Enter your work email so we can send the quote.";
      if (v.length > 254 || !EMAIL_RE.test(v)) return "Enter an email address like name@company.com.";
      return null;
    case "phone": {
      if (!v) return "Enter a phone number we can reach you on.";
      const digits = normalizePhone(v);
      if (!/^\+?\d{10,15}$/.test(digits)) return "Enter a phone number with 10 to 15 digits, for example 98765 43210.";
      return null;
    }
    case "gstin":
      if (!v) return null;
      if (!GSTIN_RE.test(normalizeGstin(v))) {
        return "A GSTIN has 15 characters, like 27AAAAA0000A1Z5. Check it, or leave it blank.";
      }
      return null;
    case "message":
      return v.length > 2000 ? "Use 2,000 characters or fewer." : null;
  }
}

export function validateValues(values: QuoteValues, todayUtcMs: number): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const key of textFieldKeys) {
    const error = validateField(key, values, todayUtcMs);
    if (error) errors[key] = error;
  }
  return errors;
}

export function validateArtwork(file: { name: string; size: number } | null | undefined): string | null {
  if (!file || (file.size === 0 && !file.name)) return null;
  const lower = file.name.toLowerCase();
  if (!ARTWORK_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return "We can\u2019t accept that file type. Upload a PDF, AI, EPS, PNG or JPG.";
  }
  if (file.size === 0) return "That file is empty. Choose another file.";
  if (file.size > ARTWORK_MAX_BYTES) {
    return `That file is ${(file.size / 1024 / 1024).toFixed(1)}\u00a0MB. The limit is 20\u00a0MB, so send a smaller file or share a link in the message.`;
  }
  return null;
}

/** Order the error keys the way the form is laid out, so the summary and focus start at the top. */
export function orderedErrorKeys(errors: Record<string, string>): string[] {
  const rank = (key: string) => {
    if (key === "items") return 0;
    if (key.startsWith("qty:")) return 1;
    if (key === "artwork") return 2;
    const i = (textFieldKeys as readonly string[]).indexOf(key);
    if (i >= 0) return 10 + i;
    return 100;
  };
  return Object.keys(errors).sort((a, b) => rank(a) - rank(b));
}

export function stepOfKey(key: string): 1 | 2 | 3 {
  if (key === "items" || key === "artwork" || key.startsWith("qty:")) return 1;
  if (key === "city" || key === "pin" || key === "requiredBy" || key === "orderType") return 2;
  if (key === "form") return 3;
  return 3;
}

export const FIELD_LABELS: Record<string, string> = {
  items: "Your list",
  artwork: "Artwork",
  city: "City",
  pin: "PIN code",
  requiredBy: "Required by",
  orderType: "Order type",
  name: "Name",
  company: "Company",
  email: "Work email",
  phone: "Phone",
  gstin: "GSTIN",
  message: "Message",
};
