import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatPostDate, type BlogPost } from "@/lib/blog";
import { CategoryCover } from "./CategoryCover";

/** One post. The title link is stretched over the whole card, the same pattern as product cards. */
export function PostCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  return (
    <article
      className={cn(
        "group/card relative flex overflow-hidden rounded-card border border-rule bg-board transition-colors duration-150 hover:border-ink has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ink",
        featured ? "flex-col md:flex-row" : "h-full flex-col",
      )}
    >
      <CategoryCover
        category={post.category.slug}
        className={cn(featured ? "aspect-[16/9] md:aspect-auto md:w-2/5" : "aspect-[16/9]")}
      />
      <div className={cn("flex flex-1 flex-col gap-2 p-4 sm:p-5", featured && "md:justify-center md:p-8")}>
        <p className="text-sm font-semibold text-kraft-deep">{post.category.name}</p>
        {featured ? (
          <h2 className="font-heading text-h2">
            <Link href={`/blog/${post.slug}`} className="outline-none after:absolute after:inset-0 after:content-['']">
              {post.title}
            </Link>
          </h2>
        ) : (
          <h3 className="font-subheading text-h3">
            <Link href={`/blog/${post.slug}`} className="outline-none after:absolute after:inset-0 after:content-['']">
              {post.title}
            </Link>
          </h3>
        )}
        <p className={cn("text-slate", featured ? "max-w-[56ch] text-lg" : "line-clamp-3 text-[0.9375rem]")}>
          {post.description}
        </p>
        <p className="mt-auto pt-2 text-sm text-slate">
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          <span aria-hidden> · </span>
          {post.readingMinutes} min read
        </p>
      </div>
    </article>
  );
}
