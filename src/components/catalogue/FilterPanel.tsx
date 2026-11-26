"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useOptimistic, useState, useTransition } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  groupsToSelections,
  selectionsToQuery,
  type FilterGroupView,
  type Selections,
} from "@/lib/catalogue-ui/filters";

const COLLAPSED_OPTIONS = 7;

/**
 * Filter groups as checkboxes. The URL is the source of truth: every change calls router.replace with the new
 * query (no scroll), and the server re-renders the listing. Checkbox state is optimistic so it never lags.
 */
export function FilterPanel({
  groups,
  basePath,
  className,
}: {
  groups: FilterGroupView[];
  basePath: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const serverSelections = useMemo(() => groupsToSelections(groups), [groups]);
  const [selections, setOptimistic] = useOptimistic<Selections>(serverSelections);
  const prefix = useId();

  function toggle(groupId: string, value: string) {
    const current = selections[groupId] ?? [];
    const nextValues = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    const next: Selections = { ...selections, [groupId]: nextValues };
    if (!nextValues.length) delete next[groupId];
    startTransition(() => {
      setOptimistic(next);
      router.replace(`${basePath}${selectionsToQuery(next)}`, { scroll: false });
    });
  }

  const anyActive = Object.keys(selections).length > 0;

  return (
    <div className={cn("space-y-1", pending && "opacity-80", className)} aria-busy={pending}>
      {groups.map((group) => (
        <FilterGroup
          key={group.id}
          group={group}
          idPrefix={`${prefix}-${group.id}`}
          selected={selections[group.id] ?? []}
          onToggle={(value) => toggle(group.id, value)}
        />
      ))}
      {anyActive ? (
        <div className="pt-3">
          <Link href={basePath} scroll={false} className="link inline-flex min-h-11 items-center text-[0.9375rem] font-semibold">
            Clear all filters
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function FilterGroup({
  group,
  idPrefix,
  selected,
  onToggle,
}: {
  group: FilterGroupView;
  idPrefix: string;
  selected: string[];
  onToggle: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = group.options.length > COLLAPSED_OPTIONS;
  // Keep selected options visible even when the list is collapsed.
  const visible = expanded || !hasMore
    ? group.options
    : group.options.filter((o, i) => i < COLLAPSED_OPTIONS || selected.includes(o.value));

  return (
    <fieldset className="border-b border-rule py-3 first:pt-0">
      <legend className="font-subheading mb-1 float-left w-full text-base">{group.label}</legend>
      <ul className="clear-both">
        {visible.map((option, i) => {
          const checked = selected.includes(option.value);
          const id = `${idPrefix}-${i}`;
          return (
            <li key={option.value}>
              <label
                htmlFor={id}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 py-1 text-[0.9375rem]",
                  option.count === 0 && !checked && "text-slate",
                )}
              >
                <input
                  id={id}
                  type="checkbox"
                  name={group.id}
                  value={option.value}
                  checked={checked}
                  onChange={() => onToggle(option.value)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-control border bg-board peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                    checked ? "border-2 border-ink bg-lime" : "border-control",
                  )}
                >
                  {checked ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                </span>
                <span className={cn("min-w-0 flex-1 break-words", checked && "font-semibold")}>{option.label}</span>
                <span className="font-condensed text-sm tabular-nums text-slate">{option.count}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {hasMore ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1 text-[0.9375rem] font-semibold underline underline-offset-4"
        >
          {expanded ? "Show fewer" : `Show all ${group.options.length}`}
          <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
        </button>
      ) : null}
    </fieldset>
  );
}
