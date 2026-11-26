"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { ENQUIRY_STORAGE_KEY, type EnquiryItem } from "@/lib/enquiry";

type EnquiryContextValue = {
  items: EnquiryItem[];
  count: number;
  /** Adds the item, or updates quantity if an item with the same key exists. */
  add: (item: EnquiryItem) => void;
  update: (key: string, patch: Partial<EnquiryItem>) => void;
  remove: (key: string) => void;
  clear: () => void;
  has: (key: string) => boolean;
};

const EnquiryContext = createContext<EnquiryContextValue | null>(null);

const EMPTY: EnquiryItem[] = [];
let cache: EnquiryItem[] | null = null;
const listeners = new Set<() => void>();

function read(): EnquiryItem[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(ENQUIRY_STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as EnquiryItem[]) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: EnquiryItem[]) {
  cache = next;
  try {
    window.localStorage.setItem(ENQUIRY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private mode, quota); the list still works for this session.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ENQUIRY_STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);

  const add = useCallback((item: EnquiryItem) => {
    const current = read();
    const existing = current.find((i) => i.key === item.key);
    write(
      existing
        ? current.map((i) => (i.key === item.key ? ({ ...i, quantity: item.quantity ?? i.quantity } as EnquiryItem) : i))
        : [...current, item],
    );
  }, []);

  const update = useCallback((key: string, patch: Partial<EnquiryItem>) => {
    write(read().map((i) => (i.key === key ? ({ ...i, ...patch } as EnquiryItem) : i)));
  }, []);

  const remove = useCallback((key: string) => write(read().filter((i) => i.key !== key)), []);
  const clear = useCallback(() => write(EMPTY), []);
  const has = useCallback((key: string) => items.some((i) => i.key === key), [items]);

  const value = useMemo(
    () => ({ items, count: items.length, add, update, remove, clear, has }),
    [items, add, update, remove, clear, has],
  );

  return <EnquiryContext.Provider value={value}>{children}</EnquiryContext.Provider>;
}

export function useEnquiry() {
  const ctx = useContext(EnquiryContext);
  if (!ctx) throw new Error("useEnquiry must be used inside <EnquiryProvider>");
  return ctx;
}
