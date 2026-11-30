"use client";

import { useState } from "react";
import Link from "next/link";
import { Package, Ruler, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import type { EnquiryItem } from "@/lib/enquiry";
import { QtyChips, TextField } from "./fields";
import { describeItem, domIdFromKey } from "./items";
import { parseQuantity, validateQuantity } from "./validation";

export function qtyFieldId(key: string) {
  return `quote-qty-${domIdFromKey(key)}`;
}

function ItemRow({
  item,
  error,
  onError,
}: {
  item: EnquiryItem;
  error?: string;
  onError: (key: string, message: string | undefined) => void;
}) {
  const { update, remove } = useEnquiry();
  const { title, detail } = describeItem(item);
  const [text, setText] = useState(item.quantity === null ? "" : String(item.quantity));
  const errorKey = `qty:${item.key}`;
  const Icon = item.kind === "catalogue" ? Package : Ruler;

  function setQuantity(raw: string) {
    setText(raw);
    const qty = parseQuantity(raw);
    update(item.key, { quantity: qty });
    if (error) onError(errorKey, validateQuantity(qty) ?? undefined);
  }

  return (
    <li className="rounded-card border border-rule bg-bone/50 p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-card bg-flute text-kraft-deep">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">
            {item.kind === "catalogue" ? (
              <Link href={`/product/${item.productSlug}`} className="link">
                {title}
              </Link>
            ) : (
              title
            )}
          </p>
          <p className="text-sm text-slate break-words">{detail}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            remove(item.key);
            onError(errorKey, undefined);
          }}
          aria-label={`Remove ${title}${item.kind === "catalogue" && item.variantName ? `, ${item.variantName}` : ""} from your list`}
          className="shrink-0 text-slate hover:text-cut"
        >
          <Trash2 aria-hidden className="h-4 w-4" />
          <span className="hidden sm:inline">Remove</span>
        </Button>
      </div>
      <div className="mt-3 space-y-2.5 border-t border-rule pt-3">
        <TextField
          id={qtyFieldId(item.key)}
          label={
            <>
              How many?<span className="sr-only"> Quantity for {title}</span>
            </>
          }
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 5,000"
          value={text}
          error={error}
          className="max-w-48"
          onChange={(e) => setQuantity(e.target.value)}
          onBlur={() => onError(errorKey, validateQuantity(parseQuantity(text)) ?? undefined)}
        />
        <QtyChips value={text} onPick={(n) => setQuantity(String(n))} label={`Quick quantity for ${title}`} />
      </div>
    </li>
  );
}

export function ItemList({
  errors,
  onError,
}: {
  errors: Record<string, string>;
  onError: (key: string, message: string | undefined) => void;
}) {
  const { items } = useEnquiry();
  if (items.length === 0) return null;

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <ItemRow key={item.key} item={item} error={errors[`qty:${item.key}`]} onError={onError} />
      ))}
    </ul>
  );
}
