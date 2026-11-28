import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "on-ink";
type Size = "md" | "lg" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold leading-none whitespace-nowrap transition-[color,background-color,border-color,scale] duration-150 ease-out-strong active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 cursor-pointer select-none";

const variants: Record<Variant, string> = {
  // Lime tape on a box: the ink border gives the button an edge against bone (lime/bone is ~1:1).
  primary: "bg-lime text-ink border-[1.5px] border-ink hover:bg-lime-deep active:bg-lime-deep",
  secondary: "bg-transparent text-ink border-[1.5px] border-ink hover:bg-ink hover:text-bone",
  ghost: "bg-transparent text-ink border-[1.5px] border-transparent hover:bg-ink/5 underline-offset-4",
  "on-ink": "bg-lime text-ink border-[1.5px] border-lime hover:bg-lime-deep hover:border-lime-deep",
};

const sizes: Record<Size, string> = {
  sm: "min-h-10 px-3 text-sm",
  md: "min-h-11 px-4 text-[0.9375rem]",
  lg: "min-h-12 px-5 text-base",
};

export function buttonClasses({ variant = "primary", size = "md", className }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}
