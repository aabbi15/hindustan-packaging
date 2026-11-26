import { useId, type CSSProperties } from "react";
import {
  UNIT_LABEL,
  UNIT_LONG,
  affine,
  clampProportions,
  dielineLayout,
  formatNumber,
  isoBox,
  lerpPt,
  pts,
  styleLabel,
  towardsIdentity,
  type BoxStyleId,
  type Dims,
  type Pt,
  type Unit,
} from "./geometry";
import cls from "./dieline.module.css";

// Same glyph outlines as the logo mark (src/components/brand/Logo.tsx), drawn in a 100 × 100 square.
const H_PATH = "M20 20h20v22h20V20h20v60H60V58H40v22H20z";
const P_PATH = "M22 20h40a16 16 0 0 1 16 16v8a16 16 0 0 1-16 16H42v20H22zM42 36v8h18v-8z";

const VIEW_W = 640;
const VIEW_H = 540;
const SHEET_AREA = { x: 14, y: 52, w: 526, h: 262 };
const CARTON_AREA = { x: 388, y: 350, w: 236, h: 172 };
const KRAFT = "var(--color-kraft, #b5875a)";
const KRAFT_DEEP = "var(--color-kraft-deep, #7a5232)";
const FLUTE = "var(--color-flute, #e6dccb)";
const INK = "var(--color-ink, #0e0e0e)";
const CUT = "var(--color-cut, #c8102e)";
const BONE = "var(--color-bone, #f4f1ea)";
const RULE = "var(--color-rule, #dad5ca)";

export type DielineStageProps = {
  /** Real inside dimensions, in `unit`. Used for callouts and the accessible label. */
  dims: Dims;
  /** Dimensions the geometry is drawn from (tweened, already clamped for legibility). */
  drawn: Dims;
  unit: Unit;
  style: BoxStyleId;
  ply?: number | null;
  /** Play the load sequence. Turned off once it has finished. */
  intro?: boolean;
};

type Face = { o: Pt; u: Pt; v: Pt };

function letterMatrix({ o, u, v }: Face): string {
  const lu = Math.hypot(u.x, u.y) || 1;
  const lv = Math.hypot(v.x, v.y) || 1;
  const sc = (Math.min(lu, lv) * 0.95) / 100;
  const a = (u.x / lu) * sc;
  const b = (u.y / lu) * sc;
  const c = (v.x / lv) * sc;
  const d = (v.y / lv) * sc;
  const cx = o.x + u.x / 2 + v.x / 2;
  const cy = o.y + u.y / 2 + v.y / 2;
  const e = cx - (a * 50 + c * 50);
  const f = cy - (b * 50 + d * 50);
  return `matrix(${[a, b, c, d, e, f].map((n) => Math.round(n * 1000) / 1000).join(",")})`;
}

export function DielineStage({ dims, drawn, unit, style, ply, intro = false }: DielineStageProps) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const hasBottomFlaps = style !== "hsc";
  const d = clampProportions(drawn);
  const L = dielineLayout(d, SHEET_AREA, hasBottomFlaps);
  const box = isoBox(d, CARTON_AREA);
  const u = UNIT_LABEL[unit];

  const val = {
    l: formatNumber(dims.l, unit),
    w: formatNumber(dims.w, unit),
    h: formatNumber(dims.h, unit),
  };

  const label =
    `Dieline for a ${styleLabel(style)}${ply ? `, ${ply}-ply` : ""}: ${val.l} by ${val.w} by ${val.h} ${UNIT_LONG[unit]} inside, ` +
    `length by width by height. The flat layout shows four side panels, a glue flap and ${hasBottomFlaps ? "top and bottom flaps" : "top flaps"}, ` +
    `next to the folded carton.`;

  // Where each carton face starts the fold: on its own panel in the flat sheet (panels W and L either side of crease 3).
  const { bx, yCrease1: yc1, yCrease2: yc2, yTop } = L;
  const mLeft = affine([box.LT, box.F, box.LB], [{ x: bx[1], y: yc1 }, { x: bx[2], y: yc1 }, { x: bx[1], y: yc2 }]);
  const mRight = affine([box.F, box.RT, box.FB], [{ x: bx[2], y: yc1 }, { x: bx[3], y: yc1 }, { x: bx[2], y: yc2 }]);
  const mTop = affine([box.F, box.RT, box.LT], [{ x: bx[2], y: yc1 }, { x: bx[3], y: yc1 }, { x: bx[2], y: yTop }]);
  // Linear blends, pre-eased (ease-out cubic) so the CSS keyframes can stay linear.
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const foldVars = (m: typeof mLeft, delay: number) =>
    ({
      "--f0": towardsIdentity(m, 0),
      "--f1": towardsIdentity(m, ease(0.25)),
      "--f2": towardsIdentity(m, ease(0.5)),
      "--f3": towardsIdentity(m, ease(0.75)),
      "--delay": `${delay}ms`,
    }) as CSSProperties;

  const faceClass = intro ? cls.face : undefined;

  // Dimension line above the sheet.
  const dimY = L.yTop - 16;
  const segLabel = (w: number, value: string) => (w >= 86 ? `${value} ${u}` : w >= 50 ? value : null);
  const values = [val.l, val.w, val.l, val.w];
  const letters = ["L", "W", "L", "W"];
  const midY = (L.yCrease1 + L.yCrease2) / 2;
  const letterSize = Math.max(14, Math.min(40, (L.yCrease2 - L.yCrease1) * 0.45, Math.min(...L.panelWidths) * 0.55));

  // Dimension line to the right of the sheet (height of the side panels).
  const rx = L.bx[4] + 16;

  // Tape sits across the middle of the top seam, running along L.
  const tape = [lerpPt(box.F, box.RT, box.LT, 0, 0.4), lerpPt(box.F, box.RT, box.LT, 1, 0.4), lerpPt(box.F, box.RT, box.LT, 1, 0.6), lerpPt(box.F, box.RT, box.LT, 0, 0.6)];
  const tapeFrom = `translate(${-(box.RT.x - box.F.x)}px, ${-(box.RT.y - box.F.y)}px)`;
  const topPoly = pts(box.F, box.LT, box.B, box.RT);

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={label}
      className="block h-auto w-full"
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      <defs>
        <pattern id={`${id}-flute`} width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M3.5 0V7" stroke={KRAFT_DEEP} strokeOpacity="0.2" strokeWidth="1" />
        </pattern>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW_W} height={VIEW_H}>
          <path d={L.creasePath} fill="none" stroke="#fff" strokeWidth="8" pathLength={100} className={intro ? cls.maskDraw : undefined} />
        </mask>
        <clipPath id={`${id}-top`}>
          <polygon points={topPoly} />
        </clipPath>
      </defs>

      {/* Flat sheet */}
      <g className={intro ? cls.fill : undefined}>
        <path d={L.cutPath} fill={KRAFT} />
        <path d={L.cutPath} fill={`url(#${id}-flute)`} />
      </g>
      <path
        d={L.creasePath}
        fill="none"
        stroke={INK}
        strokeWidth="2"
        strokeDasharray="9 6"
        mask={`url(#${id}-mask)`}
      />
      <path d={L.cutPath} fill="none" stroke={CUT} strokeWidth="3" strokeLinejoin="miter" pathLength={100} className={intro ? cls.cut : undefined} />

      {/* Panel letters */}
      <g className={intro ? cls.callout : undefined} fill={INK} fontWeight={800} fontSize={letterSize} textAnchor="middle" style={{ fontVariationSettings: '"wdth" 112' }}>
        {letters.map((ch, i) => (
          <text key={i} x={L.bx[i] + L.panelWidths[i] / 2} y={midY + letterSize * 0.36}>
            {ch}
          </text>
        ))}
      </g>

      {/* Callouts */}
      <g className={intro ? cls.callout : undefined} fill={INK} stroke={INK} strokeWidth="1.5">
        <path d={`M${L.bx[0]} ${dimY}H${L.bx[4]}${L.bx.map((x) => `M${x} ${dimY - 6}V${dimY + 6}`).join("")}`} fill="none" />
        <path d={`M${rx} ${L.yCrease1}V${L.yCrease2}M${rx - 6} ${L.yCrease1}H${rx + 6}M${rx - 6} ${L.yCrease2}H${rx + 6}`} fill="none" />
        <g stroke="none" fontSize="20" textAnchor="middle">
          {values.map((v, i) => {
            const text = segLabel(L.panelWidths[i], v);
            return text ? (
              <text key={i} x={L.bx[i] + L.panelWidths[i] / 2} y={dimY - 10} fontWeight={600} style={{ fontVariationSettings: '"wdth" 87.5' }}>
                {text}
              </text>
            ) : null;
          })}
          <g textAnchor="start" style={{ fontVariationSettings: '"wdth" 87.5' }}>
            <text x={rx + 12} y={midY - 16} fontSize="16" fill="var(--color-slate, #55524b)">
              H
            </text>
            <text x={rx + 12} y={midY + 5} fontWeight={600}>
              {val.h}
            </text>
            <text x={rx + 12} y={midY + 24} fontSize="16" fill="var(--color-slate, #55524b)">
              {u}
            </text>
          </g>
        </g>
      </g>

      {/* Title block */}
      <path d={`M14 332H${VIEW_W - 14}`} stroke={RULE} strokeWidth="1.5" />
      <g fontSize="19" style={{ fontVariationSettings: '"wdth" 87.5' }}>
        <path d="M24 366H66" stroke={CUT} strokeWidth="3" />
        <text x="78" y="372" fill={INK}>
          Cut
        </text>
        <path d="M130 366H172" stroke={INK} strokeWidth="2" strokeDasharray="9 6" />
        <text x="184" y="372" fill={INK}>
          Fold
        </text>
        <text x="24" y="430" fontSize="21" fontWeight={650} fill={INK} style={{ fontVariationSettings: '"wdth" 100' }}>
          {styleLabel(style)}
        </text>
        <text x="24" y="460" fill={INK}>
          {val.l} × {val.w} × {val.h} {u} inside
        </text>
        {ply !== undefined ? (
          <text x="24" y="488" fill="var(--color-slate, #55524b)">
            {ply ? `${ply}-ply board` : "Ply not chosen yet"}
          </text>
        ) : null}
      </g>

      {/* Folded carton: faces start on the flat sheet and fold into place */}
      <g>
        <g className={faceClass} style={foldVars(mLeft, 800)}>
          <polygon points={pts(box.LT, box.F, box.FB, box.LB)} fill={KRAFT_DEEP} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d={H_PATH} fill={BONE} transform={letterMatrix({ o: box.LT, u: { x: box.F.x - box.LT.x, y: box.F.y - box.LT.y }, v: { x: box.LB.x - box.LT.x, y: box.LB.y - box.LT.y } })} />
        </g>
        <g className={faceClass} style={foldVars(mRight, 860)}>
          <polygon points={pts(box.F, box.RT, box.RB, box.FB)} fill={KRAFT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path
            d={P_PATH}
            fill={BONE}
            fillRule="evenodd"
            transform={letterMatrix({ o: box.F, u: { x: box.RT.x - box.F.x, y: box.RT.y - box.F.y }, v: { x: box.FB.x - box.F.x, y: box.FB.y - box.F.y } })}
          />
        </g>
        <g className={faceClass} style={foldVars(mTop, 920)}>
          <polygon points={topPoly} fill={FLUTE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <g clipPath={`url(#${id}-top)`}>
            <polygon
              points={pts(...tape)}
              fill="var(--color-lime, #d6ff3d)"
              stroke={INK}
              strokeWidth="1.5"
              className={intro ? cls.tape : undefined}
              style={{ "--tape-from": tapeFrom } as CSSProperties}
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
