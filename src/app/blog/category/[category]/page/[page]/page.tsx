import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BlogListing } from "@/components/blog/BlogListing";
import { getBlogCategory } from "@/lib/blog/categories";
import { getPostsByCategory, paginate } from "@/lib/blog";

export const revalidate = 3600;

type Props = { params: Promise<{ category: string; page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, page } = await params;
  const c = getBlogCategory(category);
  if (!c) return {};
  return {
    title: `${c.name}, page ${page}`,
    description: c.description,
    alternates: { canonical: `/blog/category/${c.slug}/page/${page}` },
  };
}

export default async function BlogCategoryPageN({ params }: Props) {
  const { category, page: raw } = await params;
  const c = getBlogCategory(category);
  const n = Number(raw);
  if (!c || !Number.isInteger(n) || n < 1) notFound();
  if (n === 1) redirect(`/blog/category/${c.slug}`);
  const posts = getPostsByCategory(c.slug);
  if (n > paginate(posts, n).pages) notFound();
  return (
    <BlogListing
      title={`${c.name}, page ${n}`}
      intro={c.description}
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Blog", href: "/blog" },
        { label: c.name, href: `/blog/category/${c.slug}` },
        { label: `Page ${n}` },
      ]}
      posts={posts}
      page={n}
      basePath={`/blog/category/${c.slug}`}
      activeCategory={c.slug}
    />
  );
}
