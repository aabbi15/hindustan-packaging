import type { ComponentProps, ReactNode } from "react";
import { Check } from "lucide-react";
import { parseQuantity } from "./validation";
import { Field, FieldError, Hint, Input } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

/** aria-describedby for a control built with <Field htmlFor={id}>: hint first, then the error. */
export function describedBy(id: string, { hint, error }: { hint?: boolean; error?: boolean }) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function TextField({
  id,
  label,
  hint,
  error,
  optional,
  className,
  ...props
}: Omit<ComponentProps<"input">, "id"> & {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
}) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} optional={optional} className={className}>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint: Boolean(hint), error: Boolean(error) })}
        {...props}
      />
    </Field>
  );
}

type Option = { value: string; label: string };

/** Radio group drawn as chips. Native radios (arrow keys work); selected = lime fill + check + heavier border. */
export function OptionGroup({
  id,
  legend,
  name,
  value,
  onChange,
  options,
  hint,
  error,
  className,
  size = "md",
}: {
  id: string;
  legend: ReactNode;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  hint?: ReactNode;
  error?: string;
  className?: string;
  size?: "md" | "sm";
}) {
  return (
    <fieldset
      className={cn("space-y-1.5", className)}
      aria-describedby={describedBy(id, { hint: Boolean(hint), error: Boolean(error) })}
    >
      <legend className="mb-1.5 text-[0.9375rem] font-semibold">{legend}</legend>
      {hint ? <Hint id={`${id}-hint`}>{hint}</Hint> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value || "none"} className="relative">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-control border border-control bg-board px-3 text-[0.9375rem] transition-colors duration-150 hover:border-ink",
                size === "md" ? "min-h-11" : "min-h-11 sm:min-h-10",
                "peer-checked:border-2 peer-checked:border-ink peer-checked:bg-lime peer-checked:font-semibold",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                "peer-checked:[&_.chk]:block",
              )}
            >
              <Check aria-hidden className="chk hidden h-4 w-4" />
              {option.label}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  );
}

export const QTY_PRESETS = [500, 1000, 2500, 5000, 10000] as const;

/** One-tap quantities (Flipkart/Zepto style) so most buyers never type a number. The text field stays for anything else. */
export function QtyChips({
  value,
  onPick,
  label = "Common quantities",
  className,
}: {
  value: string;
  onPick: (quantity: number) => void;
  label?: string;
  className?: string;
}) {
  const current = parseQuantity(value);
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {QTY_PRESETS.map((n) => {
        const selected = current === n;
        return (
          <button
            key={n}
            type="button"
            aria-pressed={selected}
            onClick={() => onPick(n)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-3.5 text-sm tabular-nums transition-[color,background-color,border-color,scale] duration-150 ease-out-strong active:scale-[0.97] sm:min-h-10",
              selected ? "border-ink bg-lime font-semibold" : "border-control bg-board hover:border-ink",
            )}
          >
            {selected ? <Check aria-hidden className="h-3.5 w-3.5" /> : null}
            {n.toLocaleString("en-IN")}
          </button>
        );
      })}
    </div>
  );
}
