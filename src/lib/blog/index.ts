import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked, type Tokens } from "marked";
import { BLOG_CATEGORIES, getBlogCategory, type BlogCategory } from "./categories";

/**
 * File-based blog. One Markdown file per post in /content/blog, named <slug>.md.
 *
 * Publishing is date-driven: a post is live once its `date` (an India calendar date) has arrived. Write a batch
 * with one date per day and they appear daily with no redeploy (pages revalidate hourly). `draft: true` keeps a
 * post hidden regardless of date. See docs/BLOG.md.
 */

const CONTENT_DIR = path.join(process.cwd(), "content", "blog");
export const POSTS_PER_PAGE = 9;

export type BlogFaq = { q: string; a: string };
export type BlogLink = { label: string; href: string };

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  /** Answer-first block shown at the top of the post and reused as the extractable "short answer". */
  summary: string;
  category: BlogCategory;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM-DD, set when a post is materially revised. */
  updated: string | null;
  author: string;
  faq: BlogFaq[];
  related: BlogLink[];
  body: string;
  readingMinutes: number;
};

export type TocItem = { id: string; text: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in India, so "daily" posts go live at midnight IST, not UTC. */
export function todayIst(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function str(value: unknown, field: string, file: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`content/blog/${file}: "${field}" is required`);
  return value.trim();
}

function parsePost(file: string): { post: BlogPost; draft: boolean } {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  const { data, content } = matter(raw);

  const date = str(data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date, "date", file);
  if (!DATE_RE.test(date)) throw new Error(`content/blog/${file}: "date" must look like 2026-12-01`);
  const updatedRaw = data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : data.updated;
  const updated = updatedRaw ? String(updatedRaw) : null;
  if (updated && !DATE_RE.test(updated)) throw new Error(`content/blog/${file}: "updated" must look like 2026-12-01`);

  const categorySlug = str(data.category, "category", file);
  const category = getBlogCategory(categorySlug);
  if (!category) {
    throw new Error(
      `content/blog/${file}: unknown category "${categorySlug}". Use one of: ${BLOG_CATEGORIES.map((c) => c.slug).join(", ")}`,
    );
  }

  const faq: BlogFaq[] = Array.isArray(data.faq)
    ? data.faq.map((item: { q?: unknown; a?: unknown }) => ({ q: str(item.q, "faq.q", file), a: str(item.a, "faq.a", file) }))
    : [];
  const related: BlogLink[] = Array.isArray(data.related)
    ? data.related.map((item: { label?: unknown; href?: unknown }) => ({
        label: str(item.label, "related.label", file),
        href: str(item.href, "related.href", file),
      }))
    : [];

  const words = content.split(/\s+/).filter(Boolean).length;

  return {
    draft: data.draft === true,
    post: {
      slug,
      title: str(data.title, "title", file),
      description: str(data.description, "description", file),
      summary: str(data.summary, "summary", file),
      category,
      date,
      updated,
      author: typeof data.author === "string" && data.author.trim() ? data.author.trim() : "Hindustan Packaging team",
      faq,
      related,
      body: content.trim(),
      readingMinutes: Math.max(1, Math.round(words / 210)),
    },
  };
}

let cache: { post: BlogPost; draft: boolean }[] | null = null;

function loadAll(): { post: BlogPost; draft: boolean }[] {
  // Re-read on every call in development so edits show immediately; parse once per server process in production.
  if (cache && process.env.NODE_ENV === "production") return cache;
  const files = fs.existsSync(CONTENT_DIR) ? fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md")) : [];
  const all = files.map(parsePost);
  const seen = new Set<string>();
  for (const { post } of all) {
    if (seen.has(post.slug)) throw new Error(`Duplicate blog slug: ${post.slug}`);
    seen.add(post.slug);
  }
  cache = all;
  return all;
}

/** Live posts, newest first. */
export function getPublishedPosts(): BlogPost[] {
  const today = todayIst();
  return loadAll()
    .filter(({ post, draft }) => !draft && post.date <= today)
    .map(({ post }) => post)
    .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1));
}

export function getPost(slug: string): BlogPost | null {
  return getPublishedPosts().find((p) => p.slug === slug) ?? null;
}

export function getPostsByCategory(slug: string): BlogPost[] {
  return getPublishedPosts().filter((p) => p.category.slug === slug);
}

/** Same-category posts first, then the newest others. Never includes the post itself. */
export function getRelatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const others = getPublishedPosts().filter((p) => p.slug !== post.slug);
  const same = others.filter((p) => p.category.slug === post.category.slug);
  const rest = others.filter((p) => p.category.slug !== post.category.slug);
  return [...same, ...rest].slice(0, limit);
}

export function getCategoriesWithPosts(): (BlogCategory & { count: number })[] {
  const posts = getPublishedPosts();
  return BLOG_CATEGORIES.map((c) => ({ ...c, count: posts.filter((p) => p.category.slug === c.slug).length })).filter(
    (c) => c.count > 0,
  );
}

export function paginate<T>(items: T[], page: number) {
  const pages = Math.max(1, Math.ceil(items.length / POSTS_PER_PAGE));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * POSTS_PER_PAGE, current * POSTS_PER_PAGE), page: current, pages };
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Markdown to HTML. Headings get ids (for the contents list and deep links); tables scroll on phones. */
export function renderPost(body: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();
  const idFor = (text: string) => {
    const base = slugifyHeading(text) || "section";
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };

  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }: Tokens.Heading) {
        const id = idFor(text);
        if (depth === 2) toc.push({ id, text });
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
    },
  });

  const html = (marked.parse(body, { async: false }) as string)
    .replaceAll("<table>", '<div class="table-scroll"><table>')
    .replaceAll("</table>", "</table></div>");
  return { html, toc };
}

export function formatPostDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
