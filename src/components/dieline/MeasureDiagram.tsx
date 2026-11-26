import { isoBox, pts, type Pt } from "./geometry";

const KRAFT = "var(--color-kraft, #b5875a)";
const KRAFT_DEEP = "var(--color-kraft-deep, #7a5232)";
const FLUTE = "var(--color-flute, #e6dccb)";
const INK = "var(--color-ink, #0e0e0e)";

/** Open-top carton with the three inside measurements marked. Static; used on /custom-packaging. */
export function MeasureDiagram({ className }: { className?: string }) {
  const b = isoBox({ l: 150, w: 100, h: 90 }, { x: 70, y: 40, w: 340, h: 250 });
  const down = (p: Pt, n: number): Pt => ({ x: p.x, y: p.y + n });
  const depth = b.FB.y - b.F.y;
  // Dimension lines sit just outside the box.
  const off = (p: Pt, dx: number, dy: number): Pt => ({ x: p.x + dx, y: p.y + dy });
  const lStart = off(b.FB, 6, 16);
  const lEnd = off(b.RB, 6, 16);
  const wStart = off(b.FB, -6, 16);
  const wEnd = off(b.LB, -6, 16);
  const hTop = off(b.RT, 22, 0);
  const hBottom = off(b.RB, 22, 0);
  const mid = (a: Pt, c: Pt): Pt => ({ x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 });
  const lMid = mid(lStart, lEnd);
  const wMid = mid(wStart, wEnd);
  const hMid = mid(hTop, hBottom);

  return (
    <svg viewBox="0 0 480 360" role="img" aria-label="An open carton with its length, width and height marked on the inside." className={className}>
      {/* floor, back walls, then front faces */}
      <polygon points={pts(down(b.F, depth), down(b.LT, depth), down(b.B, depth), down(b.RT, depth))} fill={KRAFT_DEEP} />
      <polygon points={pts(b.LT, b.B, down(b.B, depth), down(b.LT, depth))} fill={KRAFT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={pts(b.B, b.RT, down(b.RT, depth), down(b.B, depth))} fill={FLUTE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={pts(b.LT, b.F, b.FB, b.LB)} fill={KRAFT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={pts(b.F, b.RT, b.RB, b.FB)} fill={KRAFT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={pts(b.F, b.LT, b.B, b.RT)} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />

      <g fill="none" stroke={INK} strokeWidth="1.75">
        <path d={`M${lStart.x} ${lStart.y}L${lEnd.x} ${lEnd.y}M${lStart.x - 5} ${lStart.y - 8}V${lStart.y + 8}M${lEnd.x - 5} ${lEnd.y - 8}V${lEnd.y + 8}`} />
        <path d={`M${wStart.x} ${wStart.y}L${wEnd.x} ${wEnd.y}M${wStart.x + 5} ${wStart.y - 8}V${wStart.y + 8}M${wEnd.x + 5} ${wEnd.y - 8}V${wEnd.y + 8}`} />
        <path d={`M${hTop.x} ${hTop.y}V${hBottom.y}M${hTop.x - 7} ${hTop.y}H${hTop.x + 7}M${hBottom.x - 7} ${hBottom.y}H${hBottom.x + 7}`} />
      </g>
      <g fill={INK} fontSize="20" fontWeight={650} style={{ fontVariationSettings: '"wdth" 100' }}>
        <text x={lMid.x + 24} y={lMid.y + 24} textAnchor="middle">
          Length
        </text>
        <text x={wMid.x - 24} y={wMid.y + 24} textAnchor="middle">
          Width
        </text>
        <text x={hMid.x + 12} y={hMid.y + 7}>
          Height
        </text>
      </g>
    </svg>
  );
}
