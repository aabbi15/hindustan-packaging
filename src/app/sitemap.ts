import type { MetadataRoute } from "next";
import { getAllProducts, getCategoryTree, productHref, categoryHref, subcategoryHref } from "@/lib/catalogue";
import { getCategoriesWithPosts, getPublishedPosts } from "@/lib/blog";
import { site } from "@/lib/site";

// Rebuilt hourly so posts dated for today appear in the sitemap without a redeploy.
export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();
  const entry = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly") => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  const staticRoutes = [
    entry("/", 1, "weekly"),
    entry("/products", 0.9, "weekly"),
    entry("/custom-packaging", 0.9),
    entry("/industries", 0.7),
    entry("/how-we-work", 0.6),
    entry("/about", 0.5),
    entry("/contact", 0.6),
    entry("/quote", 0.8),
    entry("/blog", 0.8, "daily"),
  ];

  const blogCategories = getCategoriesWithPosts().map((c) => entry(`/blog/category/${c.slug}`, 0.6, "weekly"));
  const blogPosts = getPublishedPosts().map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: new Date(`${p.updated ?? p.date}T00:00:00Z`),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const categories = getCategoryTree().flatMap((c) => [
    entry(categoryHref(c), 0.8, "weekly"),
    ...c.children.map((s) => entry(subcategoryHref(c, s), 0.7, "weekly")),
  ]);

  const products = getAllProducts().map((p) => entry(productHref(p), 0.6));

  return [...staticRoutes, ...blogCategories, ...blogPosts, ...categories, ...products];
}
