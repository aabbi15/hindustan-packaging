"use client";

import { useRef } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { FilterGroupView } from "@/lib/catalogue-ui/filters";
import { FilterPanel } from "./FilterPanel";

/** Phone and tablet filters: a button that opens a bottom sheet built on the native <dialog>. */
export function FilterSheet({
  groups,
  basePath,
  activeCount,
  resultCount,
}: {
  groups: FilterGroupView[];
  basePath: string;
  activeCount: number;
  resultCount: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  function open() {
    ref.current?.showModal();
    document.body.style.overflow = "hidden";
  }

  function close() {
    ref.current?.close();
  }

  return (
    <>
      <Button variant="secondary" onClick={open} aria-haspopup="dialog" className="lg:hidden">
        <SlidersHorizontal aria-hidden className="h-4 w-4" />
        Filters
        {activeCount > 0 ? (
          <span className="rounded-control bg-lime px-1.5 py-0.5 text-sm leading-none text-ink ring-1 ring-ink">
            {activeCount}
          </span>
        ) : null}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="filter-sheet-title"
        onClose={() => {
          document.body.style.overflow = "";
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 h-auto max-h-[85dvh] w-full max-w-none translate-y-0 flex-col overflow-hidden rounded-t-card border border-b-0 border-rule bg-bone p-0 text-ink shadow-[0_-12px_32px_-12px_rgb(14_14_14/0.35)] transition-transform duration-200 ease-out-quick backdrop:bg-ink/50 open:flex starting:open:translate-y-full lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-rule px-4 py-2 sm:px-6">
          <h2 id="filter-sheet-title" className="font-subheading text-h3">
            Filters
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close filters"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-control hover:bg-ink/5"
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <FilterPanel groups={groups} basePath={basePath} />
        </div>
        <div className="pb-safe border-t border-rule bg-bone px-4 pt-3 sm:px-6">
          <Button size="lg" onClick={close} className="w-full" aria-live="polite">
            {resultCount === 1 ? "Show 1 product" : `Show ${resultCount} products`}
          </Button>
        </div>
      </dialog>
    </>
  );
}
