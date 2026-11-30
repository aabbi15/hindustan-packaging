import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BlogListing } from "@/components/blog/BlogListing";
import { getPublishedPosts, paginate } from "@/lib/blog";

export const revalidate = 3600;

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return {
    title: `Packaging guides and tips, page ${page}`,
    description: "Older packaging guides on corrugated boxes, e-commerce packaging and food packaging.",
    alternates: { canonical: `/blog/page/${page}` },
  };
}

export default async function BlogPageN({ params }: Props) {
  const { page: raw } = await params;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) notFound();
  if (n === 1) redirect("/blog");
  const posts = getPublishedPosts();
  if (n > paginate(posts, n).pages) notFound();
  return (
    <BlogListing
      title={`Packaging guides and tips, page ${n}`}
      intro="Older guides on corrugated boxes, e-commerce packaging and food packaging."
      crumbs={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: `Page ${n}` }]}
      posts={posts}
      page={n}
      basePath="/blog"
    />
  );
}
