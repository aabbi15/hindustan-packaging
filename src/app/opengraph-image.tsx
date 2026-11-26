import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name}: corrugated boxes and paper packaging`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0e0e0e";
const BONE = "#f4f1ea";
const LIME = "#d6ff3d";

// Same geometry as the logo mark (src/components/brand/Logo.tsx).
const H_PATH = "M20 20h20v22h20V20h20v60H60V58H40v22H20z";
const P_PATH = "M22 20h40a16 16 0 0 1 16 16v8a16 16 0 0 1-16 16H42v20H22zM42 36v8h18v-8z";

/** Archivo, expanded and heavy, to match the wordmark. Falls back to the bundled font if it can't be fetched. */
async function loadWordmarkFont(): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800")).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const font = await loadWordmarkFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BONE,
          color: INK,
          fontFamily: font ? "Archivo" : "sans-serif",
        }}
      >
        <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 88px", gap: 56 }}>
          <svg width="300" height="300" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M50 0 93.3 25 93.3 75 50 100 6.7 75 6.7 25z" fill={INK} />
            <g transform="matrix(0.433 -0.25 0.433 0.25 6.7 25)">
              <rect x="0" y="40" width="100" height="20" fill={LIME} />
            </g>
            <g transform="matrix(0.433 0.25 0 0.5 6.7 25)">
              <path d={H_PATH} fill={BONE} />
            </g>
            <g transform="matrix(0.433 -0.25 0 0.5 50 50)">
              <path d={P_PATH} fill={BONE} fillRule="evenodd" />
            </g>
            <path d="M6.7 25 50 50 93.3 25M50 50v50" fill="none" stroke={BONE} strokeWidth="2" strokeLinejoin="round" />
          </svg>

          <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 80,
                lineHeight: 0.98,
                letterSpacing: -2,
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              <span>Hindustan</span>
              <span>Packaging</span>
            </div>
            <div style={{ marginTop: 28, fontSize: 30, lineHeight: 1.25, color: "#55524b", width: 620 }}>
              Delivery boxes and food packaging, made to your size.
            </div>
          </div>
        </div>
        <div style={{ height: 36, background: LIME, borderTop: `4px solid ${INK}` }} />
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Archivo", data: font, style: "normal", weight: 800 }] : undefined,
    },
  );
}
