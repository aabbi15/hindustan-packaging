"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Hint, Input, Select } from "@/components/ui/Field";
import { ChipButton } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { BOX_STYLES, type BoxStyleId } from "./geometry";
import { DielineView, DimensionInputs, UnitToggle, dimInputId } from "./parts";
import { useBoxState } from "./useBoxState";

const PLIES = [3, 5, 7];

const PRINT_OPTIONS = [
  "Plain, no printing",
  "One colour, flexographic",
  "Two colours, flexographic",
  "Three colours, flexographic",
  "Four colours, flexographic",
  "Offset print",
  "Not sure yet",
];

/** Full builder for /custom-packaging: style, size, unit, ply, printing and quantity beside the live dieline. */
export function DielineBuilder({ initialStyle = "rsc", className }: { initialStyle?: BoxStyleId; className?: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const s = useBoxState({ initialStyle });
  const style = BOX_STYLES.find((b) => b.id === s.style)!;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        s.submit((key) => document.getElementById(dimInputId(baseId, key))?.focus());
      }}
      className={cn("grid gap-8 lg:grid-cols-12 lg:gap-10", className)}
    >
      <div className="md:max-w-2xl lg:col-span-7 lg:max-w-none">
        <DielineView dims={s.dims} drawn={s.drawn} unit={s.unit} style={s.style} ply={s.ply} />
        <p className="mt-3 text-sm text-slate" aria-live="polite">
          {style.drawn
            ? `${style.label}. ${style.note}`
            : `The drawing shows a regular slotted container for now. We confirm the ${style.short.toLowerCase()} layout when we quote. ${style.note}`}
        </p>
      </div>

      <div className="space-y-6 md:max-w-2xl lg:col-span-5 lg:max-w-none">
        <fieldset className="space-y-2">
          <legend className="text-[0.9375rem] font-semibold">Box style</legend>
          <div className="flex flex-wrap gap-2">
            {BOX_STYLES.map((b) => (
              <ChipButton key={b.id} selected={s.style === b.id} onClick={() => s.setStyle(b.id)}>
                {b.short}
              </ChipButton>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-[0.9375rem] font-semibold">Inside size</legend>
          <DimensionInputs baseId={baseId} unit={s.unit} raw={s.raw} errors={s.errors} onChange={s.setDim} onBlur={s.blurDim} />
          <UnitToggle unit={s.unit} onChange={s.setUnit} />
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-[0.9375rem] font-semibold">Ply</legend>
          <div className="flex flex-wrap gap-2">
            {PLIES.map((p) => (
              <ChipButton key={p} selected={s.ply === p} onClick={() => s.setPly(s.ply === p ? null : p)}>
                {p}-ply
              </ChipButton>
            ))}
          </div>
          <Hint>Not sure? Leave it blank and we will suggest a ply for your load.</Hint>
        </fieldset>

        <Field label="Printing" htmlFor={`${baseId}-print`} optional>
          <Select id={`${baseId}-print`} name="printing" value={s.printing} onChange={(e) => s.setPrinting(e.target.value)} autoComplete="off">
            <option value="">Choose a printing option</option>
            {PRINT_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Quantity" htmlFor={`${baseId}-qty`} optional error={s.quantityError} hint="How many boxes you plan to order.">
          <Input
            id={`${baseId}-qty`}
            name="quantity"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            placeholder="500…"
            value={s.quantity}
            aria-invalid={s.quantityError ? true : undefined}
            aria-describedby={`${baseId}-qty-hint${s.quantityError ? ` ${baseId}-qty-error` : ""}`}
            onChange={(e) => s.setQuantity(e.target.value)}
            className="tabular-nums"
          />
        </Field>

        <Button type="submit" size="lg" className="w-full sm:w-auto">
          Get a quote for this size
        </Button>
      </div>
    </form>
  );
}
