import { ImageResponse } from "next/og";
import { getPost } from "@/lib/blog";
import { site } from "@/lib/site";

export const alt = `${site.name} blog`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

const INK = "#0e0e0e";
const BONE = "#f4f1ea";
const LIME = "#d6ff3d";

/** A branded share card per post: category, title and the site name, in the brand colours. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  const title = post?.title ?? `${site.name} blog`;
  const category = post?.category.name ?? "Packaging guides";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: BONE, color: INK, fontFamily: "sans-serif" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px", gap: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", background: INK, color: LIME, padding: "8px 18px", fontSize: 28, fontWeight: 700 }}>
              {category}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: title.length > 70 ? 56 : 68, lineHeight: 1.08, fontWeight: 800, letterSpacing: -1.5 }}>
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#55524b" }}>{site.name}</div>
        </div>
        <div style={{ height: 36, background: LIME, borderTop: `4px solid ${INK}`, display: "flex" }} />
      </div>
    ),
    size,
  );
}
