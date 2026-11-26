import Link from "next/link";
import type { ComponentProps } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8", className)} {...props} />;
}

export function Section({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("py-12 lg:py-24", className)} {...props} />;
}

export function Badge({ className, tone = "kraft", ...props }: ComponentProps<"span"> & { tone?: "kraft" | "lime" | "ink" }) {
  const tones = {
    kraft: "border border-kraft-deep/40 text-kraft-deep bg-board",
    lime: "bg-lime text-ink",
    ink: "bg-ink text-bone",
  };
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-control px-2 py-0.5 text-sm font-medium", tones[tone], className)}
      {...props}
    />
  );
}

/** Selectable option chip. Selected = lime fill + check + heavier border; never colour alone. */
export function ChipButton({
  selected,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-[0.9375rem] transition-colors duration-150 cursor-pointer",
        selected ? "border-2 border-ink bg-lime font-semibold" : "border-control bg-board hover:border-ink",
        className,
      )}
      {...props}
    >
      {selected ? <Check aria-hidden className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("text-sm text-slate", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 ? <ChevronRight aria-hidden className="h-3.5 w-3.5" /> : null}
            {item.href && i < items.length - 1 ? (
              <Link href={item.href} className="link">
                {item.label}
              </Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined} className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  title,
  intro,
  children,
  className,
}: {
  title: string;
  intro?: string | null;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-4", className)}>
      {children}
      <h1 className="font-heading text-h1">{title}</h1>
      {intro ? <p className="max-w-[68ch] text-lg text-slate">{intro}</p> : null}
    </header>
  );
}
