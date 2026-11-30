"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import type { CustomBoxEnquiryItem } from "@/lib/enquiry";
import { describedBy, OptionGroup, QtyChips, TextField } from "./fields";
import { BOX_STYLES, PLY_OPTIONS, PRINT_OPTIONS, UNIT_OPTIONS } from "./items";
import { MAX_DIMENSION, parseDecimal, parseQuantity, validateQuantity } from "./validation";

type Unit = CustomBoxEnquiryItem["unit"];
type Errors = Partial<Record<"style" | "length" | "width" | "height" | "quantity", string>>;

const DIMS = [
  { key: "length", label: "Length" },
  { key: "width", label: "Width" },
  { key: "height", label: "Height" },
] as const;

function dimError(value: string, label: string): string | undefined {
  const n = parseDecimal(value);
  if (n === null) return value.trim() ? `${label} should be a number, like 300.` : `Enter the ${label.toLowerCase()}.`;
  if (n <= 0) return `${label} must be more than 0.`;
  if (n > MAX_DIMENSION) return `${label} is too large. Check the unit.`;
  return undefined;
}

export function CustomBoxForm() {
  const { add } = useEnquiry();
  const [style, setStyle] = useState("");
  const [unit, setUnit] = useState<Unit>("mm");
  const [dims, setDims] = useState({ length: "", width: "", height: "" });
  const [ply, setPly] = useState("");
  const [printing, setPrinting] = useState("None");
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState("");

  function validateAll(): Errors {
    const next: Errors = {};
    if (!style) next.style = "Choose a box style, or Other if you\u2019re not sure.";
    for (const { key, label } of DIMS) {
      const error = dimError(dims[key], label);
      if (error) next[key] = error;
    }
    const qtyError = validateQuantity(parseQuantity(quantity));
    if (qtyError) next.quantity = qtyError;
    return next;
  }

  function submit() {
    const next = validateAll();
    setErrors(next);
    const first = (["style", "length", "width", "height", "quantity"] as const).find((k) => next[k]);
    if (first) {
      document.getElementById(`quote-box-${first}`)?.focus();
      return;
    }
    add({
      kind: "custom_box",
      key: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      style,
      length: parseDecimal(dims.length),
      width: parseDecimal(dims.width),
      height: parseDecimal(dims.height),
      unit,
      ply: ply ? Number(ply) : null,
      printing,
      quantity: parseQuantity(quantity),
    });
    setStatus("Custom box added to your list.");
    setStyle("");
    setDims({ length: "", width: "", height: "" });
    setQuantity("");
  }

  const setError = (key: keyof Errors, error: string | undefined) => setErrors((cur) => ({ ...cur, [key]: error }));

  // These controls sit inside the main <form>, so Enter must add the box instead of submitting the quote.
  return (
    <div
      className="space-y-5"
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <Field label="Box style" htmlFor="quote-box-style" error={errors.style}>
        <Select
          id="quote-box-style"
          value={style}
          aria-invalid={errors.style ? true : undefined}
          aria-describedby={describedBy("quote-box-style", { error: Boolean(errors.style) })}
          onChange={(e) => {
            setStyle(e.target.value);
            setStatus("");
            if (errors.style) setError("style", undefined);
          }}
        >
          <option value="">Choose a style…</option>
          {BOX_STYLES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-[0.9375rem] font-semibold">Internal size (inside the box)</legend>
        <OptionGroup
          id="quote-box-unit"
          legend={<span className="sr-only">Unit</span>}
          name="cb-unit"
          value={unit}
          onChange={(v) => setUnit(v as Unit)}
          options={UNIT_OPTIONS}
          size="sm"
        />
        <div className="grid grid-cols-3 gap-3">
          {DIMS.map(({ key, label }) => (
            <TextField
              key={key}
              id={`quote-box-${key}`}
              label={
                <>
                  {label}
                  <span className="sr-only"> in {unit === "inch" ? "inches" : unit}</span>
                </>
              }
              inputMode="decimal"
              autoComplete="off"
              value={dims[key]}
              error={errors[key]}
              onChange={(e) => {
                setDims((cur) => ({ ...cur, [key]: e.target.value }));
                setStatus("");
                if (errors[key]) setError(key, undefined);
              }}
              onBlur={() => {
                if (dims[key]) setError(key, dimError(dims[key], label));
              }}
            />
          ))}
        </div>
      </fieldset>

      <OptionGroup
        id="quote-box-ply"
        legend="Ply"
        name="cb-ply"
        value={ply}
        onChange={setPly}
        options={PLY_OPTIONS}
      />

      <OptionGroup
        id="quote-box-print"
        legend="Printing"
        name="cb-print"
        value={printing}
        onChange={setPrinting}
        options={PRINT_OPTIONS}
      />

      <TextField
        id="quote-box-quantity"
        label="How many boxes?"
        placeholder="e.g. 1,000"
        inputMode="numeric"
        autoComplete="off"
        value={quantity}
        error={errors.quantity}
        onChange={(e) => {
          setQuantity(e.target.value);
          setStatus("");
          if (errors.quantity) setError("quantity", undefined);
        }}
        onBlur={() => {
          if (quantity) setError("quantity", validateQuantity(parseQuantity(quantity)) ?? undefined);
        }}
        className="max-w-48"
      />
      <QtyChips
        value={quantity}
        onPick={(n) => {
          setQuantity(String(n));
          setStatus("");
          if (errors.quantity) setError("quantity", undefined);
        }}
      />

      <Button onClick={submit}>
        <Plus aria-hidden className="h-4 w-4" />
        Add custom box to list
      </Button>
      <p role="status" className="min-h-5 text-sm font-medium text-ok">
        {status}
      </p>
    </div>
  );
}
