"use client";

import type { ReactNode } from "react";
import { Check, Package, Ruler } from "lucide-react";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { Button } from "@/components/ui/Button";
import { site } from "@/lib/site";
import { describeItem } from "./items";

const REASSURANCE = [
  "Free quote. Nothing to pay on this page.",
  site.replyPromise ? `We reply ${site.replyPromise}.` : "We reply with a quote, or with questions if we need more detail.",
  "Your details are used only to reply to this request.",
];

/**
 * The quote "basket", like an order summary at checkout. On desktop it is sticky beside the form and carries the
 * send button (`cta`). On phones a compact copy appears in the last step so people review before sending.
 */
export function QuoteSummary({
  cta,
  compact = false,
  onEdit,
}: {
  cta?: ReactNode;
  compact?: boolean;
  onEdit?: () => void;
}) {
  const { items } = useEnquiry();

  return (
    <section
      aria-labelledby={compact ? "quote-review-title" : "quote-summary-title"}
      className="overflow-hidden rounded-card border border-ink bg-board shadow-[0_1px_0_rgb(14_14_14/0.06),0_12px_28px_-18px_rgb(14_14_14/0.4)]"
    >
      <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-bone">
        <h2 id={compact ? "quote-review-title" : "quote-summary-title"} className="font-subheading text-lg">
          {compact ? "Review your list" : "Your quote request"}
        </h2>
        <span className="rounded-full bg-lime px-2.5 py-0.5 text-sm font-bold tabular-nums text-ink">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="p-4">
        {items.length === 0 ? (
          <div className="flex items-start gap-3 text-sm text-slate">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-flute text-kraft-deep">
              <Package className="h-5 w-5" />
            </span>
            <p>
              <span className="block font-semibold text-ink">Your list is empty</span>
              Add a product or a custom size on the left and it shows up here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-rule">
            {items.map((item) => {
              const { title, detail } = describeItem(item);
              const Icon = item.kind === "catalogue" ? Package : Ruler;
              return (
                <li key={item.key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-flute text-kraft-deep">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.9375rem] font-semibold break-words">{title}</p>
                    <p className="text-sm text-slate break-words">{detail}</p>
                  </div>
                  <p className="shrink-0 text-right text-sm tabular-nums">
                    {item.quantity ? (
                      <span className="font-semibold">{item.quantity.toLocaleString("en-IN")}</span>
                    ) : (
                      <span className="font-medium text-cut">Add qty</span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {compact && onEdit ? (
          <Button variant="ghost" size="sm" onClick={onEdit} className="mt-3 -ml-3 underline">
            Edit list
          </Button>
        ) : null}
      </div>

      {compact ? null : (
        <div className="space-y-4 border-t border-rule bg-bone/60 p-4">
          <ul className="space-y-2 text-sm">
            {REASSURANCE.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ok text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
          {cta}
        </div>
      )}
    </section>
  );
}
