import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogListing } from "@/components/blog/BlogListing";
import { BLOG_CATEGORIES, getBlogCategory } from "@/lib/blog/categories";
import { getPostsByCategory } from "@/lib/blog";

export const revalidate = 3600;

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const c = getBlogCategory(category);
  if (!c) return {};
  return {
    title: c.name,
    description: c.description,
    alternates: { canonical: `/blog/category/${c.slug}` },
  };
}

export default async function BlogCategoryPage({ params }: Props) {
  const { category } = await params;
  const c = getBlogCategory(category);
  if (!c) notFound();
  return (
    <BlogListing
      title={c.name}
      intro={c.description}
      crumbs={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: c.name }]}
      posts={getPostsByCategory(c.slug)}
      page={1}
      basePath={`/blog/category/${c.slug}`}
      activeCategory={c.slug}
    />
  );
}
