"use client";

import { useState } from "react";
import { Check, Rows3, Table2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { getSpecFields, specRows } from "@/lib/catalogue-ui/specs";
import { useVariant } from "./VariantProvider";

// Opaque lime tint (sticky cells must not be see-through).
const SELECTED_BG = "bg-[color-mix(in_srgb,var(--color-lime)_40%,white)]";

/**
 * All variants of a product. md and up: a real <table> (sticky header, sticky first column, selected row marked).
 * Phones: one stacked <dl> card per variant, with a toggle to "Compare as table" (horizontal scroll).
 * Server-rendered, so the specs are in the HTML for search engines.
 */
export function SpecTable({ productName }: { productName: string }) {
  const { variants, selected, select } = useVariant();
  const [compare, setCompare] = useState(false);
  const fields = getSpecFields(variants);

  if (variants.length === 0 || fields.length === 0) return null;

  return (
    <div>
      <div className="mb-3 md:hidden">
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={compare}
          onClick={() => setCompare((v) => !v)}
          className="min-h-11"
        >
          {compare ? <Rows3 aria-hidden className="h-4 w-4" /> : <Table2 aria-hidden className="h-4 w-4" />}
          {compare ? "Show as cards" : "Compare as table"}
        </Button>
      </div>

      {/* Stacked cards (phones) */}
      <ul className={cn("space-y-3", compare ? "hidden" : "md:hidden")}>
        {variants.map((v) => {
          const isSelected = selected?.variant_id === v.variant_id;
          const rows = specRows(v, fields);
          return (
            <li
              key={v.variant_id}
              className={cn("rounded-card border bg-board p-4", isSelected ? "border-2 border-ink" : "border-rule")}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="font-subheading text-base">{v.variant_name}</h3>
                <button
                  type="button"
                  onClick={() => select(v.variant_id)}
                  aria-pressed={isSelected}
                  aria-label={`${isSelected ? "Selected" : "Select"} ${v.variant_name}`}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control border px-3 text-[0.9375rem]",
                    isSelected ? "border-2 border-ink bg-lime font-semibold" : "border-control bg-board hover:border-ink",
                  )}
                >
                  {isSelected ? <Check aria-hidden className="h-4 w-4" /> : null}
                  {isSelected ? "Selected" : "Select"}
                </button>
              </div>
              <dl className="grid grid-cols-[minmax(5.5rem,auto)_1fr] gap-x-4 text-[0.9375rem]">
                {rows.map((row) => (
                  <div key={row.key} className="col-span-2 grid grid-cols-subgrid border-t border-rule py-1.5">
                    <dt className="text-slate">{row.label}</dt>
                    <dd className="font-condensed font-medium tabular-nums break-words">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>

      {/* Table (tablet, desktop, or phones in compare mode) */}
      <div
        className={cn(
          "max-h-[34rem] overflow-auto overscroll-x-contain border border-rule bg-board",
          compare ? "block" : "hidden md:block",
        )}
        tabIndex={0}
        role="region"
        aria-label={`${productName} specifications table`}
      >
        <table className="font-condensed w-full min-w-max border-collapse text-left text-[0.875rem] tabular-nums lg:text-[0.9375rem]">
          <caption className="sr-only">Specifications for every {productName} option</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky top-0 left-0 z-20 border-r border-b border-rule bg-flute px-3 py-2.5 font-semibold"
              >
                Option
              </th>
              {fields.map((f) => (
                <th
                  key={f.key}
                  scope="col"
                  className={cn(
                    "sticky top-0 z-10 border-b border-rule bg-flute px-3 py-2.5 font-semibold whitespace-nowrap",
                    f.wrap && "min-w-56",
                  )}
                >
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((v, i) => {
              const isSelected = selected?.variant_id === v.variant_id;
              const stripe = i % 2 === 1 ? "bg-bone" : "bg-board";
              return (
                <tr key={v.variant_id} className={isSelected ? SELECTED_BG : stripe}>
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 border-r border-rule p-0 text-left font-semibold",
                      isSelected ? SELECTED_BG : stripe,
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => select(v.variant_id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex min-h-11 w-full cursor-pointer items-center gap-1.5 px-3 text-left whitespace-nowrap hover:underline",
                        isSelected && "border-l-4 border-ink pl-2",
                      )}
                    >
                      {isSelected ? <Check aria-hidden className="h-4 w-4 shrink-0" /> : null}
                      {v.variant_name}
                    </button>
                  </th>
                  {fields.map((f) => (
                    <td key={f.key} className={cn("px-3 py-2", f.wrap ? "min-w-56 font-sans" : "whitespace-nowrap")}>
                      {f.value(v) ?? "—"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
