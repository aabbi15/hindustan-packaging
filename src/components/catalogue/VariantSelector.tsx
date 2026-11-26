"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChipButton } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { variantChipLabels, variantNoun } from "@/lib/catalogue-ui/format";
import { useVariant } from "./VariantProvider";

/** Chips for choosing a size/option. One scrollable row with snap and an overflow fade on phones, wrapping from md up. */
export function VariantSelector() {
  const { variants, selected, select } = useVariant();
  const labelId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const [moreRight, setMoreRight] = useState(false);

  const labels = variantChipLabels(variants);
  const noun = variantNoun(variants);
  const label = variants.length > 1 ? `Choose ${noun === "option" ? "an" : "a"} ${noun}` : noun.charAt(0).toUpperCase() + noun.slice(1);

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setMoreRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, variants]);

  if (variants.length === 0) return null;

  return (
    <div>
      <p id={labelId} className="font-subheading mb-2 text-base">
        {label}
        {variants.length > 1 ? <span className="ml-2 font-normal text-slate">{variants.length} available</span> : null}
      </p>
      <div className="relative">
        <div
          ref={scroller}
          role="group"
          aria-labelledby={labelId}
          onScroll={measure}
          className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {variants.map((v) => (
            <ChipButton
              key={v.variant_id}
              selected={selected?.variant_id === v.variant_id}
              onClick={() => select(v.variant_id)}
              className="shrink-0 snap-start"
            >
              {labels.get(v.variant_id)}
            </ChipButton>
          ))}
        </div>
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 -mr-4 w-10 bg-linear-to-l from-bone to-transparent transition-opacity duration-150 sm:-mr-6 md:hidden",
            moreRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </div>
  );
}
