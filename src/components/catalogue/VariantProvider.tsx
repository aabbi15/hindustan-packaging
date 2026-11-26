"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { UiVariant } from "@/lib/catalogue-ui/types";

type VariantContextValue = {
  variants: UiVariant[];
  selected: UiVariant | null;
  select: (variantId: string) => void;
};

const VariantContext = createContext<VariantContextValue | null>(null);

/**
 * Holds the selected variant for a product page. The first render comes from the server (which read `?v=`),
 * so shared links render the right variant without a flash. Choosing a variant updates state immediately and
 * mirrors it into the URL with router.replace (no scroll, no history entry).
 */
export function VariantProvider({
  variants,
  initialVariantId,
  children,
}: {
  variants: UiVariant[];
  initialVariantId: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [selectedId, setSelectedId] = useState(initialVariantId);

  const select = useCallback(
    (variantId: string) => {
      setSelectedId(variantId);
      const params = new URLSearchParams(window.location.search);
      params.set("v", variantId);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname],
  );

  const value = useMemo<VariantContextValue>(
    () => ({ variants, selected: variants.find((v) => v.variant_id === selectedId) ?? null, select }),
    [variants, selectedId, select],
  );

  return <VariantContext.Provider value={value}>{children}</VariantContext.Provider>;
}

export function useVariant() {
  const ctx = useContext(VariantContext);
  if (!ctx) throw new Error("useVariant must be used inside <VariantProvider>");
  return ctx;
}
