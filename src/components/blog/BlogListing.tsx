import Link from "next/link";
import { QuoteBand } from "@/components/home/QuoteBand";
import { Breadcrumbs, Container, type Crumb } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { getCategoriesWithPosts, getPublishedPosts, paginate, type BlogPost } from "@/lib/blog";
import { PostCard } from "./PostCard";
import { Pagination } from "./Pagination";

/** Shared by /blog, /blog/page/n and the category hubs. */
export function BlogListing({
  title,
  intro,
  crumbs,
  posts,
  page,
  basePath,
  activeCategory,
}: {
  title: string;
  intro: string;
  crumbs: Crumb[];
  posts: BlogPost[];
  page: number;
  basePath: string;
  activeCategory?: string;
}) {
  const categories = getCategoriesWithPosts();
  const total = getPublishedPosts().length;
  const { items, page: current, pages } = paginate(posts, page);
  // The newest post gets the large card, on the first page of the main index and category hubs only.
  const featured = current === 1 ? items[0] : null;
  const rest = featured ? items.slice(1) : items;

  const chip = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[0.9375rem] transition-colors duration-150";

  return (
    <>
      <div className="border-b border-rule bg-flute">
        <Container className="py-8 lg:py-12">
          <Breadcrumbs items={crumbs} className="mb-4" />
          <h1 className="font-heading text-h1">{title}</h1>
          <p className="mt-3 max-w-[62ch] text-lg text-slate">{intro}</p>
          <nav aria-label="Blog topics" className="mt-6">
            <ul className="flex flex-wrap gap-2">
              <li>
                <Link
                  href="/blog"
                  aria-current={!activeCategory ? "page" : undefined}
                  className={cn(chip, !activeCategory ? "border-ink bg-ink font-semibold text-bone" : "border-control bg-board hover:border-ink")}
                >
                  All posts <span className="tabular-nums opacity-70">{total}</span>
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/blog/category/${c.slug}`}
                    aria-current={activeCategory === c.slug ? "page" : undefined}
                    className={cn(
                      chip,
                      activeCategory === c.slug ? "border-ink bg-ink font-semibold text-bone" : "border-control bg-board hover:border-ink",
                    )}
                  >
                    {c.name} <span className="tabular-nums opacity-70">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </div>

      <Container className="py-10 lg:py-14">
        {items.length === 0 ? (
          <p className="rounded-card border border-dashed border-control bg-board p-6 text-slate">
            No posts here yet. New guides are added regularly.
          </p>
        ) : (
          <div className="space-y-5">
            {featured ? <PostCard post={featured} featured /> : null}
            {rest.length > 0 ? (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((post) => (
                  <li key={post.slug}>
                    <PostCard post={post} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
        <Pagination basePath={basePath} page={current} pages={pages} />
      </Container>

      <QuoteBand />
    </>
  );
}
