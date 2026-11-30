"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, Phone, Plus, Minus, ShoppingCart, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { buttonClasses } from "@/components/ui/Button";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { cn } from "@/lib/cn";
import { telHref } from "@/lib/site";

export type NavCategory = {
  name: string;
  href: string;
  description: string | null;
  children: { name: string; href: string }[];
};

const PRIMARY_LINKS = [
  { label: "Custom boxes", href: "/custom-packaging" },
  { label: "Industries", href: "/industries" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** The quote list works like a basket, so it wears a basket icon: people already know what a cart-with-count means. */
function EnquiryLink({ className }: { className?: string }) {
  const { count } = useEnquiry();
  return (
    <Link
      href="/quote"
      aria-label={count ? `Quote list, ${count} ${count === 1 ? "item" : "items"}` : "Quote list"}
      className={cn("inline-flex h-11 items-center gap-2 rounded-control px-2.5 hover:bg-ink/5", className)}
    >
      <span className="relative">
        <ShoppingCart aria-hidden className="h-6 w-6" />
        {count ? (
          <span
            key={count}
            className="badge-pop absolute -right-2.5 -top-2 min-w-5 rounded-full border border-ink bg-lime px-1 text-center text-xs font-bold leading-[1.15rem]"
          >
            {count}
          </span>
        ) : null}
      </span>
      <span className="hidden text-[0.9375rem] font-medium 2xl:inline">Quote list</span>
    </Link>
  );
}

export function HeaderClient({ categories, phone }: { categories: NavCategory[]; phone: string | null }) {
  const pathname = usePathname();
  const [megaOpen, setMegaOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const megaId = useId();
  const megaRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);

  if (megaOpen && openedAt !== pathname) {
    setMegaOpen(false);
  }

  useEffect(() => {
    drawerRef.current?.close();
  }, [pathname]);

  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!megaRef.current?.contains(target) && !triggerRef.current?.contains(target)) setMegaOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [megaOpen]);

  return (
    <>
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Hindustan Packaging home" className="rounded-control">
          <span className="hidden xl:block">
            <Logo variant="horizontal" />
          </span>
          <span className="block xl:hidden">
            <Logo variant="monogram" />
          </span>
        </Link>

        <nav aria-label="Main" className="ml-2 hidden lg:block xl:ml-6">
          <ul className="flex items-center gap-1">
            <li>
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={megaOpen}
                aria-controls={megaId}
                onClick={() => {
                  setOpenedAt(pathname);
                  setMegaOpen((o) => !o);
                }}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded-control px-3 font-medium hover:bg-ink/5",
                  (megaOpen || pathname.startsWith("/product")) && "underline decoration-2 underline-offset-8",
                )}
              >
                Products
                <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform duration-200 ease-out-strong", megaOpen && "rotate-180")} />
              </button>
            </li>
            {PRIMARY_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={pathname.startsWith(l.href) ? "page" : undefined}
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control px-3 font-medium hover:bg-ink/5 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:gap-2">
          <EnquiryLink />
          <span className="hidden lg:block">
            <Link href="/quote" className={buttonClasses()}>
              Get a quote
            </Link>
          </span>
          <button
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            onClick={() => drawerRef.current?.showModal()}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-control hover:bg-ink/5 lg:hidden"
          >
            <Menu aria-hidden className="h-6 w-6" />
          </button>
        </div>
      </div>

      {megaOpen ? (
        <div
          id={megaId}
          ref={megaRef}
          className="menu-in absolute inset-x-0 top-full hidden border-b border-rule bg-board shadow-[0_12px_24px_-12px_rgb(14_14_14/0.25)] lg:block"
        >
          <div className="mx-auto grid max-w-[1280px] grid-cols-3 gap-x-8 gap-y-8 px-8 py-8">
            {categories.map((c) => (
              <div key={c.href}>
                <Link href={c.href} className="font-subheading text-lg hover:underline">
                  {c.name}
                </Link>
                <ul className="mt-2 space-y-0.5">
                  {c.children.map((s) => (
                    <li key={s.href}>
                      <Link href={s.href} className="inline-block py-1 text-[0.9375rem] text-slate hover:text-ink hover:underline">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-rule">
            <div className="mx-auto flex max-w-[1280px] items-center justify-between px-8 py-4 text-[0.9375rem]">
              <span className="text-slate">Need a size that isn&apos;t listed? We make corrugated boxes to your dimensions.</span>
              <Link href="/products" className="link font-semibold">
                Browse all products
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <MobileDrawer ref={drawerRef} categories={categories} phone={phone} />
    </>
  );
}

function MobileDrawer({
  ref,
  categories,
  phone,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  categories: NavCategory[];
  phone: string | null;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="sheet-fade m-0 h-dvh max-h-none w-full max-w-none bg-bone p-0 text-ink backdrop:bg-ink/40 lg:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-rule px-4">
          <Logo variant="monogram" />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => ref.current?.close()}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-control hover:bg-ink/5"
          >
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-4 py-2">
          <p className="pb-1 pt-3 text-sm font-semibold text-slate">Products</p>
          <ul className="divide-y divide-rule border-y border-rule">
            {categories.map((c) => {
              const isOpen = expanded === c.href;
              const panelId = `drawer-${c.href.replace(/\W/g, "-")}`;
              return (
                <li key={c.href}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setExpanded(isOpen ? null : c.href)}
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between py-2 text-left font-subheading text-lg"
                  >
                    {c.name}
                    {isOpen ? <Minus aria-hidden className="h-5 w-5" /> : <Plus aria-hidden className="h-5 w-5" />}
                  </button>
                  <ul id={panelId} hidden={!isOpen} className="pb-3 pl-3">
                    <li>
                      <Link href={c.href} className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                        All {c.name.toLowerCase()}
                      </Link>
                    </li>
                    {c.children.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} className="flex min-h-11 items-center text-slate">
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
          <ul className="mt-4 space-y-1">
            {PRIMARY_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-12 items-center font-subheading text-lg">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="pb-safe shrink-0 space-y-2 border-t border-rule px-4 pt-3">
          <Link href="/quote" className={buttonClasses({ size: "lg", className: "w-full" })}>
            Get a quote
          </Link>
          {phone ? (
            <a href={telHref(phone)} className={buttonClasses({ variant: "secondary", size: "lg", className: "w-full" })}>
              <Phone aria-hidden className="h-4 w-4" />
              Call {phone}
            </a>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
