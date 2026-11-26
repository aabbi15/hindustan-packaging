"use client";

import { getSpecFields, specRows } from "@/lib/catalogue-ui/specs";
import { useVariant } from "./VariantProvider";

/** Key specs of the selected variant. Only fields that have a value are shown. */
export function SelectedSpecs() {
  const { variants, selected } = useVariant();
  if (!selected) return null;
  const fields = getSpecFields(variants);
  const rows = specRows(selected, fields).filter((r) => r.key !== "notes");
  if (rows.length === 0) return null;

  return (
    <section aria-live="polite" className="rounded-card border border-rule bg-board p-4">
      <h2 className="font-subheading mb-3 text-base">Specs for {selected.variant_name}</h2>
      <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 text-[0.9375rem]">
        {rows.map((row) => (
          <div key={row.key} className="col-span-2 grid grid-cols-subgrid border-t border-rule pt-2 first:border-t-0 first:pt-0">
            <dt className="text-slate">{row.label}</dt>
            <dd className="font-condensed font-medium tabular-nums break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
      {selected.variant_notes ? <p className="mt-3 border-t border-rule pt-2 text-sm text-slate">{selected.variant_notes}</p> : null}
    </section>
  );
}
