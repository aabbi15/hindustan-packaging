"use client";

import { useCallback, type CSSProperties, type ElementType, type ReactNode } from "react";

type Tag = "div" | "ul" | "ol" | "section" | "header" | "li" | "p";

let observer: IntersectionObserver | null = null;

/** One shared observer. Each element is revealed once and then released. */
function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer?.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
  }
  return observer;
}

/**
 * Fades and lifts its content into place the first time it scrolls into view.
 * - `block` (default): the element itself moves.
 * - `stagger`: the element stays put and its direct children arrive one after another (70ms apart).
 * Styles live in globals.css. The hidden state exists in the server markup, so there is no flash and no layout shift.
 * Never wrap above-the-fold content (the hero) in this; use the `enter` utility there.
 */
export function Reveal({
  as = "div",
  mode = "block",
  className,
  style,
  children,
  ...rest
}: {
  as?: Tag;
  mode?: "block" | "stagger";
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, "className" | "style" | "children">) {
  const Tag: ElementType = as;
  // React 19 ref callback: observe on attach, release on detach. Stable identity so re-renders don't re-attach.
  const attach = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.setAttribute("data-shown", "");
      return;
    }
    const io = getObserver();
    io.observe(el);
    return () => io.unobserve(el);
  }, []);

  return (
    <Tag
      ref={attach}
      data-reveal={mode}
      className={className}
      style={style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
