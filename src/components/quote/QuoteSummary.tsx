"use client";

import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { describeItem } from "./items";

/** Read-only recap of the enquiry list. Shown in the sticky sidebar on desktop. */
export function QuoteSummary() {
  const { items } = useEnquiry();

  return (
    <section aria-labelledby="quote-summary-title" className="rounded-card border border-rule bg-board p-4 sm:p-5">
      <h2 id="quote-summary-title" className="font-subheading text-h3">
        Your list
        <span className="ml-2 text-base font-normal text-slate">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate">Nothing added yet. Add products or a custom box in the form.</p>
      ) : (
        <ul className="mt-3 divide-y divide-rule">
          {items.map((item) => {
            const { title, detail } = describeItem(item);
            return (
              <li key={item.key} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-semibold break-words">{title}</p>
                  <p className="text-sm text-slate break-words">{detail}</p>
                </div>
                <p className="shrink-0 text-sm tabular-nums">
                  {item.quantity ? item.quantity.toLocaleString("en-IN") : <span className="text-slate">No qty</span>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
