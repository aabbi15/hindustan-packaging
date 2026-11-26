// Pure geometry for the dieline stage. No React, no DOM.
// Everything is computed directly in stage coordinates (SVG user units), so stroke widths never scale with the box.

export type Unit = "mm" | "cm" | "inch";
export type Dims = { l: number; w: number; h: number };
export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Matrix = [number, number, number, number, number, number];

export const UNITS: { id: Unit; label: string; long: string; toMm: number }[] = [
  { id: "mm", label: "mm", long: "millimetres", toMm: 1 },
  { id: "cm", label: "cm", long: "centimetres", toMm: 10 },
  { id: "inch", label: "in", long: "inches", toMm: 25.4 },
];

export const UNIT_LABEL: Record<Unit, string> = { mm: "mm", cm: "cm", inch: "in" };
export const UNIT_LONG: Record<Unit, string> = { mm: "millimetres", cm: "centimetres", inch: "inches" };

/** Sanity limits for one inside dimension, in millimetres. */
export const MIN_MM = 20;
export const MAX_MM = 3000;

export function toMm(value: number, unit: Unit) {
  return value * UNITS.find((u) => u.id === unit)!.toMm;
}

export function fromMm(mm: number, unit: Unit) {
  return mm / UNITS.find((u) => u.id === unit)!.toMm;
}

/** "12,5" and "12.5" both work. Returns null for anything that is not a positive number. */
export function parseDimension(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function formatNumber(n: number, unit: Unit) {
  const decimals = unit === "mm" ? 1 : 2;
  return String(Number(n.toFixed(decimals)));
}

export function boundsFor(unit: Unit) {
  return { min: Number(fromMm(MIN_MM, unit).toFixed(unit === "mm" ? 0 : 1)), max: Number(fromMm(MAX_MM, unit).toFixed(0)) };
}

export function validateDimension(raw: string, unit: Unit): { mm: number | null; error: string | null } {
  if (raw.trim() === "") return { mm: null, error: "Enter a size." };
  const n = parseDimension(raw);
  if (n === null) return { mm: null, error: "Use numbers only, for example 300." };
  const mm = toMm(n, unit);
  const { min, max } = boundsFor(unit);
  if (mm < MIN_MM || mm > MAX_MM) return { mm: null, error: `Enter ${min} to ${max} ${UNIT_LABEL[unit]}.` };
  return { mm, error: null };
}

/**
 * Keeps extreme boxes legible: no dimension is drawn smaller than `minRatio` of the largest one.
 * Callouts still show the real numbers.
 */
export function clampProportions(d: Dims, minRatio = 0.2): Dims {
  const m = Math.max(d.l, d.w, d.h);
  const floor = m * minRatio;
  return { l: Math.max(d.l, floor), w: Math.max(d.w, floor), h: Math.max(d.h, floor) };
}

/* ------------------------------------------------------------------ flat dieline */

export type DielineLayout = {
  /** Closed outline: fill and solid cut line. */
  cutPath: string;
  /** Dashed fold lines. */
  creasePath: string;
  /** x of each panel boundary: glue/L, L/W, W/L, L/W, W/end. */
  bx: [number, number, number, number, number];
  yTop: number;
  yCrease1: number;
  yCrease2: number;
  yBottom: number;
  glueX: number;
  sheet: Rect;
  scale: number;
  hasBottomFlaps: boolean;
  panelWidths: [number, number, number, number];
};

export function dielineLayout(dims: Dims, area: Rect, hasBottomFlaps: boolean): DielineLayout {
  const { l, w, h } = dims;
  const m = Math.max(l, w, h);
  // Glue flap and flap height in drawing units (same unit as the box).
  const g = Math.max(0.05 * m, 0.22 * Math.min(l, w));
  const f = w / 2;
  const totalW = g + 2 * l + 2 * w;
  const totalH = f + h + (hasBottomFlaps ? f : 0);
  const k = Math.min(area.w / totalW, area.h / totalH);

  const sw = totalW * k;
  const sh = totalH * k;
  const X0 = area.x + (area.w - sw) / 2;
  const yTop = area.y + (area.h - sh) / 2;
  const gk = g * k;
  const lk = l * k;
  const wk = w * k;
  const fk = f * k;
  const hk = h * k;
  // Slot between neighbouring flaps: kept visible in screen space whatever the box size.
  const slot = Math.min(Math.max(4, 0.03 * Math.min(lk, wk)), 0.5 * Math.min(lk, wk));
  const s2 = slot / 2;
  const ch = Math.min(gk * 0.7, hk * 0.2);

  const bx0 = X0 + gk;
  const bx: DielineLayout["bx"] = [bx0, bx0 + lk, bx0 + lk + wk, bx0 + 2 * lk + wk, bx0 + 2 * lk + 2 * wk];
  const yC1 = yTop + fk;
  const yC2 = yC1 + hk;
  const yB = hasBottomFlaps ? yC2 + fk : yC2;

  const r = (n: number) => Math.round(n * 100) / 100;
  const P = (cmd: string, ...n: number[]) => `${cmd}${n.map(r).join(" ")}`;

  const parts: string[] = [P("M", X0, yC1 + ch), P("L", X0 + ch, yC1), P("L", bx[0], yC1), P("L", bx[0], yTop)];
  for (let i = 1; i <= 3; i++) {
    parts.push(P("H", bx[i] - s2), P("V", yC1), P("H", bx[i] + s2), P("V", yTop));
  }
  parts.push(P("H", bx[4]), P("V", yB));
  if (hasBottomFlaps) {
    for (let i = 3; i >= 1; i--) {
      parts.push(P("H", bx[i] + s2), P("V", yC2), P("H", bx[i] - s2), P("V", yB));
    }
    parts.push(P("H", bx[0]), P("V", yC2));
  } else {
    parts.push(P("H", bx[0]));
  }
  parts.push(P("H", X0 + ch), P("L", X0, yC2 - ch), "Z");

  const crease: string[] = [P("M", bx[0], yC1), P("H", bx[4])];
  if (hasBottomFlaps) crease.push(P("M", bx[0], yC2), P("H", bx[4]));
  for (let i = 0; i <= 3; i++) crease.push(P("M", bx[i], yC1), P("V", yC2));

  return {
    cutPath: parts.join(""),
    creasePath: crease.join(""),
    bx,
    yTop,
    yCrease1: yC1,
    yCrease2: yC2,
    yBottom: yB,
    glueX: X0,
    sheet: { x: X0, y: yTop, w: sw, h: sh },
    scale: k,
    hasBottomFlaps,
    panelWidths: [lk, wk, lk, wk],
  };
}

/* ------------------------------------------------------------------ isometric carton */

const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;

export type IsoBox = {
  F: Pt;
  LT: Pt;
  RT: Pt;
  B: Pt;
  FB: Pt;
  LB: Pt;
  RB: Pt;
  scale: number;
};

/**
 * Same projection as the logo mark: left face is the W panel, right face is the L panel,
 * and the top seam (lime tape) runs along L.
 */
export function isoBox(dims: Dims, fit: Rect): IsoBox {
  const { l, w, h } = dims;
  const width = (l + w) * C30;
  const height = (l + w) * S30 + h;
  const k = Math.min(fit.w / width, fit.h / height);
  const top = fit.y + (fit.h - height * k) / 2;
  const left = fit.x + (fit.w - width * k) / 2;
  const F = { x: left + w * C30 * k, y: top + (l + w) * S30 * k };
  const LT = { x: F.x - w * C30 * k, y: F.y - w * S30 * k };
  const RT = { x: F.x + l * C30 * k, y: F.y - l * S30 * k };
  const B = { x: LT.x + (RT.x - F.x), y: LT.y + (RT.y - F.y) };
  const down = (p: Pt) => ({ x: p.x, y: p.y + h * k });
  return { F, LT, RT, B, FB: down(F), LB: down(LT), RB: down(RT), scale: k };
}

/** Affine transform taking source points p onto destination points q, as a CSS matrix(). */
export function affine(p: [Pt, Pt, Pt], q: [Pt, Pt, Pt]): Matrix {
  const [p0, p1, p2] = p;
  const [q0, q1, q2] = q;
  const ux = p1.x - p0.x;
  const uy = p1.y - p0.y;
  const vx = p2.x - p0.x;
  const vy = p2.y - p0.y;
  const det = ux * vy - uy * vx || 1e-6;
  const sx = q1.x - q0.x;
  const sy = q1.y - q0.y;
  const tx = q2.x - q0.x;
  const ty = q2.y - q0.y;
  const a = (sx * vy - tx * uy) / det;
  const c = (-sx * vx + tx * ux) / det;
  const b = (sy * vy - ty * uy) / det;
  const d = (-sy * vx + ty * ux) / det;
  const e = q0.x - (a * p0.x + c * p0.y);
  const f = q0.y - (b * p0.x + d * p0.y);
  return [a, b, c, d, e, f];
}

/** Linear blend between matrix m and the identity: t = 0 gives m, t = 1 gives identity. */
export function towardsIdentity(m: Matrix, t: number): string {
  const id: Matrix = [1, 0, 0, 1, 0, 0];
  const out = m.map((v, i) => v + (id[i] - v) * t);
  return `matrix(${out.map((n) => Math.round(n * 10000) / 10000).join(",")})`;
}

export const pts = (...p: Pt[]) => p.map((q) => `${Math.round(q.x * 100) / 100},${Math.round(q.y * 100) / 100}`).join(" ");

/** Point on the parallelogram spanned from `o` by u (towards a) and v (towards b). */
export function lerpPt(o: Pt, a: Pt, b: Pt, u: number, v: number): Pt {
  return { x: o.x + (a.x - o.x) * u + (b.x - o.x) * v, y: o.y + (a.y - o.y) * u + (b.y - o.y) * v };
}

/* ------------------------------------------------------------------ styles */

export type BoxStyleId = "rsc" | "hsc" | "fol" | "telescope" | "die-cut" | "mailer";

export const BOX_STYLES: { id: BoxStyleId; label: string; short: string; drawn: boolean; note: string }[] = [
  { id: "rsc", label: "Regular slotted container (RSC)", short: "RSC", drawn: true, note: "All flaps are the same length and the major flaps meet in the middle." },
  { id: "hsc", label: "Half slotted container (HSC)", short: "HSC", drawn: true, note: "Flaps on one end only. The other end is left open, for a separate lid or tray use." },
  { id: "fol", label: "Full overlap (FOL)", short: "FOL", drawn: false, note: "Outer flaps cover the full width of the box." },
  { id: "telescope", label: "Telescope box", short: "Telescope", drawn: false, note: "A separate lid slides over the base." },
  { id: "die-cut", label: "Die-cut box", short: "Die-cut", drawn: false, note: "Cut to a custom shape with a cutting die." },
  { id: "mailer", label: "Mailer box", short: "Mailer", drawn: false, note: "One-piece fold-up box with a tuck-in lid, for courier dispatch." },
];

export function styleLabel(id: BoxStyleId) {
  return BOX_STYLES.find((s) => s.id === id)!.label;
}

/** Product pages link with ?style=<product slug>. Map loosely by keyword, default RSC. */
export function styleFromSlug(slug: string | string[] | undefined | null): BoxStyleId {
  const s = (Array.isArray(slug) ? slug[0] : slug)?.toLowerCase() ?? "";
  if (!s) return "rsc";
  if (/\bhsc\b|half-slotted/.test(s)) return "hsc";
  if (/\bfol\b|full-overlap/.test(s)) return "fol";
  if (/telescope/.test(s)) return "telescope";
  if (/die-?cut/.test(s)) return "die-cut";
  if (/mailer|e-?commerce|courier/.test(s)) return "mailer";
  return "rsc";
}
