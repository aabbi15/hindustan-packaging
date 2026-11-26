import { isoBox, pts } from "@/components/dieline/geometry";

const KRAFT = "var(--color-kraft)";
const KRAFT_DEEP = "var(--color-kraft-deep)";
const BONE = "var(--color-bone)";
const BOARD = "var(--color-board)";
const INK = "var(--color-ink)";
const LIME = "var(--color-lime)";

const stroke = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

function Food() {
  return (
    <>
      <polygon points="36,70 134,70 124,42 46,42" fill={KRAFT_DEEP} {...stroke} />
      <rect x="40" y="70" width="90" height="58" fill={KRAFT} {...stroke} />
      <path d="M40 86H130" fill="none" {...stroke} />
      <path d="M152 92H212C212 124 192 130 182 130C172 130 152 124 152 92Z" fill={BOARD} {...stroke} />
      <rect x="148" y="84" width="68" height="9" fill={KRAFT} {...stroke} />
    </>
  );
}

function Cups() {
  return (
    <>
      <path d="M48 80H80L75.5 128H52.5Z" fill={BOARD} {...stroke} />
      <path d="M160 80H192L187.5 128H164.5Z" fill={BOARD} {...stroke} />
      <path d="M94 50H146L138 128H102Z" fill={BOARD} {...stroke} />
      <path d="M96.5 78H143.5L140.8 106H99.2Z" fill={KRAFT} {...stroke} />
      <rect x="90" y="42" width="60" height="9" fill={KRAFT_DEEP} {...stroke} />
    </>
  );
}

function Bags() {
  return (
    <>
      <path d="M170 60C170 36 194 36 194 60" fill="none" {...stroke} />
      <rect x="156" y="58" width="52" height="70" fill={KRAFT_DEEP} {...stroke} />
      <path d="M104 52C104 20 136 20 136 52" fill="none" {...stroke} />
      <rect x="82" y="48" width="76" height="80" fill={KRAFT} {...stroke} />
      <path d="M82 66H158M120 66V128" fill="none" {...stroke} />
    </>
  );
}

function Essentials() {
  const straw = (x1: number, y1: number, x2: number, y2: number) => (
    <g key={`${x1}-${y1}`}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={BOARD} strokeWidth="9" strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={KRAFT} strokeWidth="9" strokeDasharray="8 14" />
    </g>
  );
  return (
    <>
      {straw(60, 126, 96, 34)}
      {straw(82, 128, 118, 36)}
      {straw(104, 126, 140, 34)}
      <polygon points="156,128 156,52 204,52 204,128" fill={BOARD} {...stroke} />
      <path d="M156 128V52H204V110L186 128Z" fill={BOARD} {...stroke} />
      <path d="M186 128V110H204" fill={KRAFT} {...stroke} />
    </>
  );
}

function Corrugated() {
  const b = isoBox({ l: 150, w: 100, h: 90 }, { x: 34, y: 14, w: 128, h: 114 });
  // Tape runs along L across the middle of the top (same as the logo mark).
  const p = (u: number, v: number) => ({
    x: b.F.x + (b.RT.x - b.F.x) * u + (b.LT.x - b.F.x) * v,
    y: b.F.y + (b.RT.y - b.F.y) * u + (b.LT.y - b.F.y) * v,
  });
  return (
    <>
      <polygon points={pts(b.LT, b.F, b.FB, b.LB)} fill={KRAFT_DEEP} {...stroke} />
      <polygon points={pts(b.F, b.RT, b.RB, b.FB)} fill={KRAFT} {...stroke} />
      <polygon points={pts(b.F, b.LT, b.B, b.RT)} fill={BONE} {...stroke} />
      <polygon points={pts(p(0, 0.4), p(1, 0.4), p(1, 0.6), p(0, 0.6))} fill={LIME} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {/* flat sheet leaning beside it */}
      <polygon points="178,128 178,86 224,74 224,128" fill={KRAFT} {...stroke} />
      <path d="M178 100L224 88M178 114L224 102" fill="none" stroke={INK} strokeWidth="1.5" />
    </>
  );
}

function Industrial() {
  return (
    <>
      <rect x="32" y="40" width="176" height="8" fill={KRAFT_DEEP} {...stroke} />
      <path d="M32 66Q43 44 54 66T76 66T98 66T120 66T142 66T164 66T186 66T208 66" fill="none" {...stroke} />
      <rect x="32" y="82" width="176" height="8" fill={KRAFT_DEEP} {...stroke} />
      <rect x="52" y="104" width="136" height="26" fill={KRAFT} {...stroke} />
      <path d="M86 104V130M120 104V130M154 104V130" fill="none" {...stroke} />
    </>
  );
}

const ART: Record<string, () => React.JSX.Element> = {
  "food-packaging": Food,
  "cups-beverage-packaging": Cups,
  "paper-bags-pouches": Bags,
  "food-service-essentials": Essentials,
  "shipping-corrugated-boxes": Corrugated,
  "industrial-retail-packaging": Industrial,
};

/** Flat category illustrations in ink, kraft and bone. Decorative. */
export function CategoryArt({ slug, className }: { slug: string; className?: string }) {
  const Art = ART[slug] ?? Corrugated;
  return (
    <svg viewBox="0 0 240 150" aria-hidden focusable="false" className={className}>
      <path d="M16 130H224" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <Art />
    </svg>
  );
}
