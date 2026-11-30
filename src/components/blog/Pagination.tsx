import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

export function pageHref(basePath: string, page: number) {
  return page <= 1 ? basePath : `${basePath}/page/${page}`;
}

/** Real links to real URLs (not "load more"), so every page of posts can be crawled. */
export function Pagination({ basePath, page, pages }: { basePath: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages of posts" className="mt-10 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={pageHref(basePath, page - 1)} rel="prev" className={buttonClasses({ variant: "secondary" })}>
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Newer posts
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-slate tabular-nums">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link href={pageHref(basePath, page + 1)} rel="next" className={buttonClasses({ variant: "secondary" })}>
          Older posts
          <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
