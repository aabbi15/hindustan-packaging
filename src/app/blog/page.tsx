import type { Metadata } from "next";
import { BlogListing } from "@/components/blog/BlogListing";
import { JsonLd } from "@/components/home/JsonLd";
import { getPublishedPosts } from "@/lib/blog";
import { site } from "@/lib/site";

// New posts go live on their date without a redeploy: the page is rebuilt at most once an hour.
export const revalidate = 3600;

const TITLE = "Packaging guides and tips";
const INTRO =
  "Plain-language guides on corrugated boxes, e-commerce packaging and food packaging: how to size, specify and order what you need.";

export const metadata: Metadata = {
  title: TITLE,
  description: `${INTRO} From ${site.name}.`,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/feed.xml" } },
  openGraph: { title: `${TITLE} | ${site.name}`, url: "/blog", type: "website" },
};

export default function BlogIndexPage() {
  const posts = getPublishedPosts();
  const base = site.url.replace(/\/$/, "");
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${site.name} blog`,
          description: INTRO,
          url: `${base}/blog`,
          publisher: { "@type": "Organization", name: site.name, url: base },
          blogPost: posts.slice(0, 20).map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            url: `${base}/blog/${p.slug}`,
            datePublished: p.date,
          })),
        }}
      />
      <BlogListing
        title={TITLE}
        intro={INTRO}
        crumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]}
        posts={posts}
        page={1}
        basePath="/blog"
      />
    </>
  );
}
