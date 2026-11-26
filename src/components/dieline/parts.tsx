"use client";

import { useEffect, useState } from "react";
import { ChipButton } from "@/components/ui/primitives";
import { FieldError, Input, Label } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { DielineStage, type DielineStageProps } from "./DielineStage";
import { UNITS, boundsFor, type Unit } from "./geometry";
import type { DimKey } from "./useBoxState";

/** Stage with the load sequence. The intro classes drop away once it has played. */
export function DielineView(props: Omit<DielineStageProps, "intro">) {
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setIntro(false), 2100);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="border border-rule bg-board">
      <DielineStage {...props} intro={intro} />
    </div>
  );
}

const DIM_FIELDS: { key: DimKey; label: string }[] = [
  { key: "l", label: "Length" },
  { key: "w", label: "Width" },
  { key: "h", label: "Height" },
];

export function dimInputId(base: string, key: DimKey) {
  return `${base}-${key}`;
}

export function DimensionInputs({
  baseId,
  unit,
  raw,
  errors,
  onChange,
  onBlur,
}: {
  baseId: string;
  unit: Unit;
  raw: Record<DimKey, string>;
  errors: Record<DimKey, string | null>;
  onChange: (key: DimKey, value: string) => void;
  onBlur: (key: DimKey) => void;
}) {
  const unitLabel = UNITS.find((u) => u.id === unit)!.label;
  const { min, max } = boundsFor(unit);
  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {DIM_FIELDS.map(({ key, label }) => {
          const id = dimInputId(baseId, key);
          return (
            <div key={key} className="min-w-0 space-y-1.5">
              <Label htmlFor={id}>{label}</Label>
              <div className="relative">
                <Input
                  id={id}
                  name={`box-${label.toLowerCase()}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  value={raw[key]}
                  placeholder="300…"
                  aria-invalid={errors[key] ? true : undefined}
                  aria-describedby={errors[key] ? `${id}-error` : `${baseId}-range`}
                  onChange={(e) => onChange(key, e.target.value)}
                  onBlur={() => onBlur(key)}
                  className="pr-9 tabular-nums"
                />
                <span aria-hidden className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-slate">
                  {unitLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p id={`${baseId}-range`} className="mt-2 text-sm text-slate">
        Inside size, {min} to {max} {unitLabel} each. Length is the longest side of the opening.
      </p>
      <div className="mt-1.5 space-y-1" aria-live="polite">
        {DIM_FIELDS.map(({ key, label }) =>
          errors[key] ? (
            <FieldError key={key} id={`${dimInputId(baseId, key)}-error`}>
              {label}: {errors[key]}
            </FieldError>
          ) : null,
        )}
      </div>
    </div>
  );
}

export function UnitToggle({ unit, onChange, className }: { unit: Unit; onChange: (u: Unit) => void; className?: string }) {
  return (
    <div role="group" aria-label="Unit" className={cn("flex items-center gap-2", className)}>
      {UNITS.map((u) => (
        <ChipButton key={u.id} selected={unit === u.id} onClick={() => onChange(u.id)} className="min-w-14 justify-center">
          {u.label}
        </ChipButton>
      ))}
    </div>
  );
}
