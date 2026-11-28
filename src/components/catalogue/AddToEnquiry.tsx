"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { catalogueItemKey } from "@/lib/enquiry";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { useVariant } from "./VariantProvider";

/** Quantity + "Add to enquiry" + "Request a quote". Uses the variant currently selected on the page. */
export function AddToEnquiry({
  productId,
  productName,
  productSlug,
  hasVariants,
}: {
  productId: string;
  productName: string;
  productSlug: string;
  hasVariants: boolean;
}) {
  const { selected } = useVariant();
  const { add, has } = useEnquiry();
  const [quantity, setQuantity] = useState("");
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const qtyId = useId();

  // A product with variants needs one chosen before it can be added.
  const needsVariant = hasVariants && !selected;
  const variantId = selected?.variant_id ?? null;
  const key = catalogueItemKey(productId, variantId);
  const inList = has(key);
  const justAdded = addedKey === key;

  function parseQuantity(): number | null {
    const n = parseInt(quantity.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function onAdd() {
    add({
      kind: "catalogue",
      key,
      productId,
      productName,
      productSlug,
      variantId,
      variantName: selected?.variant_name ?? null,
      quantity: parseQuantity(),
    });
    setAddedKey(key);
  }

  const quoteHref = `/quote?product=${encodeURIComponent(productSlug)}${variantId ? `&variant=${encodeURIComponent(variantId)}` : ""}`;

  return (
    <div className="space-y-4">
      <Field label="Quantity" htmlFor={qtyId} optional hint="Number of pieces. You can change it later in your enquiry.">
        <Input
          id={qtyId}
          name="quantity"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 5,000"
          value={quantity}
          aria-describedby={`${qtyId}-hint`}
          onChange={(e) => {
            setQuantity(e.target.value);
            setAddedKey(null);
          }}
          className="max-w-48 font-condensed tabular-nums"
        />
      </Field>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" onClick={onAdd} disabled={needsVariant} className="sm:flex-1">
          {justAdded ? <Check aria-hidden className="check-in h-5 w-5" /> : <Plus aria-hidden className="h-5 w-5" />}
          {justAdded ? "Added to enquiry" : inList ? "Update enquiry" : "Add to enquiry"}
        </Button>
        <ButtonLink href={quoteHref} variant="secondary" size="lg" className="sm:flex-1">
          Request a quote
        </ButtonLink>
      </div>
      <p aria-live="polite" className="min-h-6 text-sm text-slate">
        {justAdded ? (
          <>
            Added{selected ? ` ${selected.variant_name}` : ""} to your enquiry.{" "}
            <Link href="/quote" className="link font-semibold text-ink">
              Review enquiry
            </Link>
          </>
        ) : inList ? (
          <>
            This option is already in your enquiry.{" "}
            <Link href="/quote" className="link font-semibold text-ink">
              Review enquiry
            </Link>
          </>
        ) : needsVariant ? (
          "Choose an option to add it to your enquiry."
        ) : null}
      </p>
    </div>
  );
}
