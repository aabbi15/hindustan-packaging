"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import {
  fromMm,
  formatNumber,
  styleLabel,
  validateDimension,
  type BoxStyleId,
  type Dims,
  type Unit,
} from "./geometry";

export type DimKey = "l" | "w" | "h";
const KEYS: DimKey[] = ["l", "w", "h"];
const DEFAULT_MM: Dims = { l: 300, w: 200, h: 150 };

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Eases the drawn geometry towards the target so the dieline redraws smoothly as the buyer types. */
function useTweenedDims(target: Dims, reduced: boolean): Dims {
  const [shown, setShown] = useState<Dims>(target);
  const shownRef = useRef<Dims>(target);

  useEffect(() => {
    if (reduced) return;
    const from = shownRef.current;
    if (from.l === target.l && from.w === target.w && from.h === target.h) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 180);
      const e = 1 - Math.pow(1 - t, 3);
      const next = {
        l: from.l + (target.l - from.l) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e,
      };
      shownRef.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  return reduced ? target : shown;
}

export type BoxStateOptions = {
  initialStyle?: BoxStyleId;
};

export function useBoxState({ initialStyle = "rsc" }: BoxStateOptions = {}) {
  const router = useRouter();
  const { add } = useEnquiry();
  const reduced = usePrefersReducedMotion();

  const [unit, setUnitState] = useState<Unit>("mm");
  const [mm, setMm] = useState<Dims>(DEFAULT_MM);
  const [raw, setRaw] = useState<Record<DimKey, string>>({ l: "300", w: "200", h: "150" });
  const [touched, setTouched] = useState<Record<DimKey, boolean>>({ l: false, w: false, h: false });
  const [style, setStyle] = useState<BoxStyleId>(initialStyle);
  const [ply, setPly] = useState<number | null>(null);
  const [printing, setPrinting] = useState("");
  const [quantity, setQuantity] = useState("");
  const [quantityError, setQuantityError] = useState<string | null>(null);

  const results = useMemo(
    () => ({
      l: validateDimension(raw.l, unit),
      w: validateDimension(raw.w, unit),
      h: validateDimension(raw.h, unit),
    }),
    [raw, unit],
  );

  const errors: Record<DimKey, string | null> = {
    l: touched.l ? results.l.error : null,
    w: touched.w ? results.w.error : null,
    h: touched.h ? results.h.error : null,
  };

  const setDim = useCallback(
    (key: DimKey, value: string) => {
      setRaw((r) => ({ ...r, [key]: value }));
      const res = validateDimension(value, unit);
      if (res.mm !== null) setMm((m) => ({ ...m, [key]: res.mm! }));
    },
    [unit],
  );

  const blurDim = useCallback((key: DimKey) => setTouched((t) => ({ ...t, [key]: true })), []);

  const setUnit = useCallback(
    (next: Unit) => {
      if (next === unit) return;
      setUnitState(next);
      // Millimetres stay the source of truth, so switching back and forth never drifts.
      setRaw({
        l: formatNumber(fromMm(mm.l, next), next),
        w: formatNumber(fromMm(mm.w, next), next),
        h: formatNumber(fromMm(mm.h, next), next),
      });
    },
    [unit, mm],
  );

  const dims: Dims = useMemo(
    () => ({ l: fromMm(mm.l, unit), w: fromMm(mm.w, unit), h: fromMm(mm.h, unit) }),
    [mm, unit],
  );
  const drawnTarget = useMemo(() => ({ l: mm.l, w: mm.w, h: mm.h }), [mm]);
  const drawn = useTweenedDims(drawnTarget, reduced);

  const submit = useCallback(
    (focusFirstInvalid: (key: DimKey) => void) => {
      const bad = KEYS.find((k) => results[k].error);
      if (bad) {
        setTouched({ l: true, w: true, h: true });
        focusFirstInvalid(bad);
        return;
      }
      let qty: number | null = null;
      if (quantity.trim() !== "") {
        const n = Number(quantity.replace(/[,\s]/g, ""));
        if (!Number.isInteger(n) || n < 1) {
          setQuantityError("Enter a whole number, for example 500.");
          return;
        }
        qty = n;
      }
      add({
        kind: "custom_box",
        key: `custom:${Date.now()}`,
        style: styleLabel(style),
        length: Number(formatNumber(dims.l, unit)),
        width: Number(formatNumber(dims.w, unit)),
        height: Number(formatNumber(dims.h, unit)),
        unit,
        ply,
        printing: printing || null,
        quantity: qty,
      });
      router.push("/quote");
    },
    [results, quantity, add, style, dims, unit, ply, printing, router],
  );

  return {
    unit,
    setUnit,
    raw,
    setDim,
    blurDim,
    errors,
    dims,
    drawn,
    style,
    setStyle,
    ply,
    setPly,
    printing,
    setPrinting,
    quantity,
    setQuantity: (v: string) => {
      setQuantity(v);
      setQuantityError(null);
    },
    quantityError,
    submit,
  };
}
