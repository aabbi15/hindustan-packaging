import { getPublishedPosts } from "@/lib/blog";
import { site } from "@/lib/site";

export const revalidate = 3600;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** RSS feed. Lets readers, aggregators and AI tools pick up each new post as soon as it goes live. */
export function GET() {
  const base = site.url.replace(/\/$/, "");
  const posts = getPublishedPosts().slice(0, 50);
  const items = posts
    .map((p) => {
      const url = `${base}/blog/${p.slug}`;
      return `<item><title>${esc(p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${p.date}T06:00:00Z`).toUTCString()}</pubDate><category>${esc(p.category.name)}</category><description>${esc(p.description)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(site.name)} blog</title><link>${base}/blog</link><atom:link href="${base}/blog/feed.xml" rel="self" type="application/rss+xml"/><description>Packaging guides and tips from ${esc(site.name)}.</description><language>en-IN</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
