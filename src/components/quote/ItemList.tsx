"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import type { EnquiryItem } from "@/lib/enquiry";
import { TextField } from "./fields";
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

  return (
    <li className="space-y-3 rounded-card border border-rule bg-board p-3 sm:p-4">
      <div className="min-w-0">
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
      <div className="flex items-end justify-between gap-3">
        <TextField
          id={qtyFieldId(item.key)}
          label={
            <>
              Quantity<span className="sr-only"> for {title}</span>
            </>
          }
          inputMode="numeric"
          autoComplete="off"
          value={text}
          error={error}
          className="w-40"
          onChange={(e) => {
            setText(e.target.value);
            const qty = parseQuantity(e.target.value);
            update(item.key, { quantity: qty });
            if (error) onError(errorKey, validateQuantity(qty) ?? undefined);
          }}
          onBlur={() => onError(errorKey, validateQuantity(parseQuantity(text)) ?? undefined)}
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            remove(item.key);
            onError(errorKey, undefined);
          }}
          aria-label={`Remove ${title}${item.kind === "catalogue" && item.variantName ? `, ${item.variantName}` : ""} from your list`}
          className="shrink-0 underline"
        >
          <Trash2 aria-hidden className="h-4 w-4" />
          Remove
        </Button>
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

  if (items.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-control bg-board p-4">
        <p className="font-semibold">Your list is empty</p>
        <p className="text-sm text-slate">Add a product from our range, or describe a custom corrugated box below.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <ItemRow key={item.key} item={item} error={errors[`qty:${item.key}`]} onError={onError} />
      ))}
    </ul>
  );
}
