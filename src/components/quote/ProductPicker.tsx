"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { catalogueItemKey } from "@/lib/enquiry";
import { describedBy, QtyChips, TextField } from "./fields";
import type { PickerProduct } from "./items";
import { parseQuantity, validateQuantity } from "./validation";

export const PRODUCT_PICKER_ID = "quote-add-product";

function groupByCategory(products: PickerProduct[]) {
  const groups = new Map<string, PickerProduct[]>();
  for (const p of products) {
    const list = groups.get(p.group);
    if (list) list.push(p);
    else groups.set(p.group, [p]);
  }
  return [...groups];
}

export function ProductPicker({ products }: { products: PickerProduct[] }) {
  const { add } = useEnquiry();
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState<{ product?: string; quantity?: string }>({});
  const [status, setStatus] = useState("");

  const product = products.find((p) => p.productId === productId);

  function submit() {
    const next: typeof errors = {};
    if (!product) next.product = "Choose a product to add.";
    const qty = parseQuantity(quantity);
    const qtyError = validateQuantity(qty);
    if (qtyError) next.quantity = qtyError;
    setErrors(next);
    if (next.product) return document.getElementById(PRODUCT_PICKER_ID)?.focus();
    if (next.quantity) return document.getElementById("quote-add-product-qty")?.focus();
    if (!product) return;

    const variant = product.variants.find((v) => v.variantId === variantId);
    add({
      kind: "catalogue",
      key: catalogueItemKey(product.productId, variant?.variantId ?? null),
      productId: product.productId,
      productName: product.productName,
      productSlug: product.productSlug,
      variantId: variant?.variantId ?? null,
      variantName: variant?.variantName ?? null,
      quantity: qty,
    });
    setStatus(`Added ${product.productName}${variant ? `, ${variant.variantName}` : ""} to your list.`);
    setProductId("");
    setVariantId("");
    setQuantity("");
  }

  if (products.length === 0) return null;

  return (
    <div
      className="space-y-4"
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <Field
        label="Product"
        htmlFor={PRODUCT_PICKER_ID}
        error={errors.product}
      >
        <Select
          id={PRODUCT_PICKER_ID}
          value={productId}
          aria-invalid={errors.product ? true : undefined}
          aria-describedby={describedBy(PRODUCT_PICKER_ID, { error: Boolean(errors.product) })}
          onChange={(e) => {
            setProductId(e.target.value);
            setVariantId("");
            setStatus("");
            if (errors.product) setErrors((cur) => ({ ...cur, product: undefined }));
          }}
        >
          <option value="">Choose a product…</option>
          {groupByCategory(products).map(([group, items]) => (
            <optgroup key={group} label={group}>
              {items.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.productName}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>

      {product && product.variants.length > 0 ? (
        <Field label="Size or variant" htmlFor="quote-add-product-variant" optional>
          <Select id="quote-add-product-variant" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
            <option value="">Any size, or not sure yet</option>
            {product.variants.map((v) => (
              <option key={v.variantId} value={v.variantId}>
                {v.variantName}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <TextField
        id="quote-add-product-qty"
        label="How many?"
        placeholder="e.g. 5,000"
        inputMode="numeric"
        autoComplete="off"
        value={quantity}
        error={errors.quantity}
        onChange={(e) => {
          setQuantity(e.target.value);
          if (errors.quantity) setErrors((cur) => ({ ...cur, quantity: undefined }));
        }}
        onBlur={() => {
          if (quantity) setErrors((cur) => ({ ...cur, quantity: validateQuantity(parseQuantity(quantity)) ?? undefined }));
        }}
        className="max-w-48"
      />
      <QtyChips
        value={quantity}
        onPick={(n) => {
          setQuantity(String(n));
          setStatus("");
          if (errors.quantity) setErrors((cur) => ({ ...cur, quantity: undefined }));
        }}
      />

      <Button onClick={submit}>
        <Plus aria-hidden className="h-4 w-4" />
        Add to list
      </Button>
      <p role="status" className="min-h-5 text-sm font-medium text-ok">
        {status}
      </p>
    </div>
  );
}
