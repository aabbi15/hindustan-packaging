import { PackageOpen } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import type { UiVariant } from "@/lib/catalogue-ui/types";

function distinct(values: Array<string | null>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

/**
 * Corrugated families are made to order: instead of a size picker, point buyers to the box configurator and
 * list the specification fields we need from them (taxonomy §8).
 */
export function ConfigureBoxPanel({ slug, variants }: { slug: string; variants: UiVariant[] }) {
  const plies = distinct(variants.map((v) => (v.ply == null ? null : `${v.ply}-ply`)));
  const flutes = distinct(variants.map((v) => v.flute?.trim() || null));

  const toSend: Array<{ label: string; note?: string }> = [
    { label: "Inside size", note: "length × width × height" },
    { label: "Ply", note: plies.length ? `listed: ${plies.join(", ")}` : undefined },
    { label: "Flute", note: flutes.length ? `listed: ${flutes.join(", ")}` : undefined },
    { label: "Print", note: "colours, logo, artwork" },
    { label: "Quantity" },
  ];

  return (
    <section aria-labelledby="configure-box" className="rounded-card border-2 border-ink bg-board p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <PackageOpen aria-hidden className="mt-1 h-6 w-6 shrink-0" />
        <div className="min-w-0">
          <h2 id="configure-box" className="font-subheading text-h3">
            Configure this box
          </h2>
          <p className="mt-1 text-[0.9375rem] text-slate">
            This box is made to your size. Set the dimensions, ply and print and we will quote it.
          </p>
        </div>
      </div>
      <p className="font-subheading mt-4 mb-1 text-base">What to send us</p>
      <ul className="divide-y divide-rule border-y border-rule text-[0.9375rem]">
        {toSend.map((item) => (
          <li key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
            <span className="font-medium">{item.label}</span>
            {item.note ? <span className="font-condensed text-slate tabular-nums">{item.note}</span> : null}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <ButtonLink href={`/custom-packaging?style=${encodeURIComponent(slug)}`} size="lg" className="sm:flex-1">
          Configure this box
        </ButtonLink>
        <ButtonLink href={`/quote?product=${encodeURIComponent(slug)}`} variant="secondary" size="lg" className="sm:flex-1">
          Request a quote
        </ButtonLink>
      </div>
    </section>
  );
}
