import type { ReactNode, SVGProps } from "react";
import { cn } from "@/lib/cn";
import type { IllustrationKind } from "@/lib/catalogue-ui/illustration-kind";

// Flat line-and-fill drawings used until real product photography exists.
// Palette follows the brand: ink outlines, kraft/flute board, bone/board paper, and the lime tape seal on boxes.
const INK = "var(--color-ink)";
const KRAFT = "var(--color-kraft)";
const KRAFT_DEEP = "var(--color-kraft-deep)";
const FLUTE = "var(--color-flute)";
const PAPER = "var(--color-board)";
const TAPE = "var(--color-lime)";

const line: SVGProps<SVGGElement> = {
  stroke: INK,
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
};

/** Isometric box faces on a 30° grid. h = wall height, w = half-width of the footprint. */
function isoBox({ w, h, cy }: { w: number; h: number; cy: number }) {
  const d = w / 2; // vertical half-depth of the diamond for a 2:1 iso footprint
  const top = `100,${cy - d} ${100 + w},${cy} 100,${cy + d} ${100 - w},${cy}`;
  const left = `${100 - w},${cy} 100,${cy + d} 100,${cy + d + h} ${100 - w},${cy + h}`;
  const right = `100,${cy + d} ${100 + w},${cy} ${100 + w},${cy + h} 100,${cy + d + h}`;
  return { top, left, right, d };
}

const drawings: Record<IllustrationKind, () => ReactNode> = {
  cup: () => (
    <g {...line}>
      <path d="M62 52 H138 L126 168 H74 Z" fill={PAPER} />
      <path d="M65.6 98 H134.4 L130.4 134 H69.6 Z" fill={KRAFT} />
      <rect x="56" y="44" width="88" height="10" rx="3" fill={PAPER} />
    </g>
  ),
  lid: () => (
    <g {...line}>
      <path d="M66 122 C66 84 134 84 134 122 Z" fill={PAPER} />
      <rect x="52" y="122" width="96" height="12" rx="3" fill={PAPER} />
      <rect x="86" y="100" width="22" height="8" rx="4" fill={FLUTE} />
      <path d="M62 134 H138" />
    </g>
  ),
  sleeve: () => (
    <g {...line}>
      <path d="M46 70 Q100 96 154 70 L142 144 Q100 166 58 144 Z" fill={KRAFT} />
      <path d="M46 70 Q100 96 154 70" fill="none" />
      <path d="M72 108 Q100 118 128 108" fill="none" stroke={PAPER} />
    </g>
  ),
  carrier: () => (
    <g {...line}>
      <path d="M44 64 H92 L86 128 H50 Z" fill={PAPER} />
      <path d="M108 64 H156 L150 128 H114 Z" fill={PAPER} />
      <path d="M32 118 H168 V160 H32 Z" fill={KRAFT} />
      <path d="M32 118 H168" />
    </g>
  ),
  bowl: () => (
    <g {...line}>
      <path d="M38 84 H162 C162 140 132 160 100 160 C68 160 38 140 38 84 Z" fill={KRAFT} />
      <rect x="34" y="76" width="132" height="10" rx="3" fill={FLUTE} />
      <rect x="76" y="160" width="48" height="8" rx="2" fill={KRAFT_DEEP} />
    </g>
  ),
  tub: () => (
    <g {...line}>
      <path d="M50 78 H150 L140 166 H60 Z" fill={KRAFT} />
      <rect x="44" y="64" width="112" height="14" rx="3" fill={PAPER} />
      <path d="M56 112 H144" stroke={PAPER} />
    </g>
  ),
  takeaway: () => (
    <g {...line}>
      <path d="M50 84 H150 L132 168 H68 Z" fill={KRAFT} />
      <path d="M50 84 L58 62 H142 L150 84 Z" fill={FLUTE} />
      <path d="M72 62 C72 28 128 28 128 62" fill="none" strokeWidth={2} />
      <path d="M90 112 H110 M86 134 H114" stroke={PAPER} />
    </g>
  ),
  clamshell: () => (
    <g {...line}>
      <path d="M34 104 C34 60 166 60 166 104 Z" fill={KRAFT} />
      <path d="M34 104 H166 L156 158 H44 Z" fill={FLUTE} />
      <rect x="88" y="98" width="24" height="10" rx="2" fill={PAPER} />
    </g>
  ),
  pizza_box: () => {
    const { top, left, right } = isoBox({ w: 76, h: 18, cy: 90 });
    return (
      <g {...line}>
        <polygon points={left} fill={KRAFT} />
        <polygon points={right} fill={KRAFT_DEEP} />
        <polygon points={top} fill={FLUTE} />
        <ellipse cx="100" cy="90" rx="38" ry="19" fill="none" strokeWidth={2} strokeDasharray="5 5" />
      </g>
    );
  },
  mailer: () => {
    const { top, left, right } = isoBox({ w: 70, h: 30, cy: 96 });
    return (
      <g {...line}>
        <polygon points={left} fill={KRAFT} />
        <polygon points={right} fill={KRAFT_DEEP} />
        <polygon points={top} fill={FLUTE} />
        <polygon points="100,78 144,96 100,114 56,96" fill="none" strokeWidth={2} />
        <path d="M86 135 q6 7 12 0" fill="none" strokeWidth={2} />
      </g>
    );
  },
  carton: () => {
    const { top, left, right } = isoBox({ w: 62, h: 62, cy: 78 });
    return (
      <g {...line}>
        <polygon points={left} fill={KRAFT} />
        <polygon points={right} fill={KRAFT_DEEP} />
        <polygon points={top} fill={FLUTE} />
        {/* Lime tape seal along the centre seam */}
        <polygon points="69,56.5 131,87.5 131,99.5 69,68.5" fill={TAPE} strokeWidth={2} />
        <polygon points="114,122 134,112 134,126 114,136" fill={PAPER} strokeWidth={2} />
      </g>
    );
  },
  bag: () => (
    <g {...line}>
      <path d="M58 56 H142 V170 H58 Z" fill={KRAFT} />
      <path d="M58 56 L100 82 L142 56" fill={FLUTE} />
      <path d="M58 56 V170" />
      <rect x="78" y="112" width="44" height="28" rx="2" fill={PAPER} strokeWidth={2} />
    </g>
  ),
  shopping_bag: () => (
    <g {...line}>
      <path d="M82 66 C82 26 118 26 118 66" fill="none" strokeWidth={3} />
      <path d="M56 66 H144 V170 H56 Z" fill={KRAFT} />
      <path d="M56 66 H144" />
      <path d="M56 66 L72 76 V170" fill="none" strokeWidth={2} />
      <rect x="82" y="108" width="42" height="28" rx="2" fill={PAPER} strokeWidth={2} />
    </g>
  ),
  pouch: () => (
    <g {...line}>
      <path d="M76 90 V62 M100 90 V54 M124 90 V62" stroke={KRAFT_DEEP} strokeWidth={9} fill="none" />
      <path d="M54 170 V98 H84 L100 78 L116 98 H146 V170 Z" fill={PAPER} />
      <path d="M54 98 H146" strokeWidth={2} />
      <path d="M72 128 H128 M72 144 H112" stroke={KRAFT} strokeWidth={3} />
    </g>
  ),
  straw: () => (
    <g {...line} transform="rotate(-35 100 100)">
      {[78, 100, 122].map((x) => (
        <g key={x}>
          <rect x={x - 7} y="20" width="14" height="160" fill={PAPER} />
          {[34, 62, 90, 118, 146].map((y) => (
            <rect key={y} x={x - 7} y={y} width="14" height="14" fill={KRAFT} stroke="none" />
          ))}
          <rect x={x - 7} y="20" width="14" height="160" fill="none" />
        </g>
      ))}
    </g>
  ),
  tray: () => (
    <g {...line}>
      <path d="M26 104 H174 L152 150 H48 Z" fill={KRAFT} />
      <path d="M26 104 L40 88 H160 L174 104 Z" fill={FLUTE} />
      <path d="M62 104 L68 134 H132 L138 104" fill="none" strokeWidth={2} />
    </g>
  ),
  sheet: () => (
    <g {...line}>
      <rect x="28" y="84" width="144" height="9" fill={KRAFT} />
      <rect x="28" y="120" width="144" height="9" fill={KRAFT} />
      <path
        d="M28 107 q9 -22 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0"
        fill="none"
        stroke={KRAFT_DEEP}
        strokeWidth={4}
      />
    </g>
  ),
  wrap: () => (
    <g {...line}>
      <rect x="44" y="50" width="108" height="112" fill={FLUTE} transform="rotate(-6 100 100)" />
      <path d="M52 60 H138 V136 L112 160 H52 Z" fill={PAPER} />
      <path d="M138 136 L112 136 V160" fill={FLUTE} />
      <path d="M68 84 H122 M68 102 H122 M68 120 H96" stroke={KRAFT} strokeWidth={3} />
    </g>
  ),
  label: () => (
    <g {...line}>
      <rect x="40" y="62" width="120" height="76" rx="6" fill={FLUTE} />
      <path d="M160 108 V132 a6 6 0 0 1 -6 6 H132 Z" fill={KRAFT} />
      <rect x="56" y="80" width="48" height="10" fill={KRAFT} stroke="none" />
      <path d="M56 106 H118 M56 120 H100" stroke={INK} strokeWidth={2} />
    </g>
  ),
};

export function ProductIllustration({
  kind,
  className,
  label,
}: {
  kind: IllustrationKind;
  className?: string;
  /** Provide when the drawing carries meaning on its own; otherwise it is hidden from assistive tech. */
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      preserveAspectRatio="xMidYMid meet"
      className={cn("block h-full w-full", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true, focusable: "false" })}
    >
      <ellipse cx="100" cy="176" rx="56" ry="5" fill={INK} opacity="0.08" />
      {drawings[kind]()}
    </svg>
  );
}

/** Bone mat with the drawing centred on it. Fixed aspect ratio so grids never shift. */
export function IllustrationMat({
  kind,
  label,
  className,
  ratio = "aspect-[4/3]",
}: {
  kind: IllustrationKind;
  label?: string;
  className?: string;
  ratio?: string;
}) {
  return (
    <div className={cn("flex items-center justify-center overflow-hidden rounded-card bg-bone p-3 sm:p-4", ratio, className)}>
      <ProductIllustration kind={kind} label={label} className="max-h-full max-w-full" />
    </div>
  );
}
