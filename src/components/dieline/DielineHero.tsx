"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { BoxStyleId } from "./geometry";
import { DielineView, DimensionInputs, UnitToggle, dimInputId } from "./parts";
import { useBoxState } from "./useBoxState";

/** Compact dieline for the home hero: drawing, three sizes, unit, and one button. */
export function DielineHero({ initialStyle = "rsc", className }: { initialStyle?: BoxStyleId; className?: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const s = useBoxState({ initialStyle });

  return (
    <div className={cn("space-y-5", className)}>
      <DielineView dims={s.dims} drawn={s.drawn} unit={s.unit} style={s.style} />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          s.submit((key) => document.getElementById(dimInputId(baseId, key))?.focus());
        }}
        className="space-y-4"
      >
        <DimensionInputs baseId={baseId} unit={s.unit} raw={s.raw} errors={s.errors} onChange={s.setDim} onBlur={s.blurDim} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <UnitToggle unit={s.unit} onChange={s.setUnit} />
          <Button type="submit" size="lg" className="w-full sm:w-auto">
            Get a quote for this size
          </Button>
        </div>
      </form>
    </div>
  );
}
