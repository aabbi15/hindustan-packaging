import Link from "next/link";
import {
  ArrowUpRight,
  Beer,
  Car,
  Cog,
  Cpu,
  FlaskConical,
  GlassWater,
  Layers,
  PackageOpen,
  Pill,
  Shirt,
  ShoppingBasket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { getIndustries } from "./industries";

const ICONS: Record<string, LucideIcon> = {
  pharmaceutical: Pill,
  fmcg: ShoppingBasket,
  textile: Shirt,
  engineering: Cog,
  "food-and-beverage": Beer,
  chemical: FlaskConical,
  electronics: Cpu,
  automotive: Car,
  ceramic: Layers,
  glass: GlassWater,
  "e-commerce": PackageOpen,
  "food-service": UtensilsCrossed,
};

function IconDot({ id }: { id: string }) {
  const Icon = ICONS[id] ?? PackageOpen;
  return (
    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-flute text-kraft-deep transition-colors duration-150 group-hover:bg-lime group-hover:text-ink">
      <Icon className="h-5 w-5" strokeWidth={1.75} />
    </span>
  );
}

/** Industry index with no photos: icon, name and a one-line summary. Each links to its section on /industries. */
export function IndustryLinks({ variant = "list" }: { variant?: "list" | "chips" }) {
  const industries = getIndustries();

  if (variant === "chips") {
    return (
      <ul className="flex flex-wrap gap-2">
        {industries.map((i) => {
          const Icon = ICONS[i.id] ?? PackageOpen;
          return (
            <li key={i.id}>
              <Link
                href={`#${i.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-control bg-board px-3 text-[0.9375rem] transition-colors duration-150 hover:border-ink hover:bg-lime"
              >
                <Icon aria-hidden className="h-4 w-4 text-kraft-deep" strokeWidth={1.75} />
                {i.name}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Reveal as="ul" mode="stagger" className="grid border-t border-rule sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
      {industries.map((i) => (
        <li key={i.id} className="border-b border-rule">
          <Link
            href={`/industries#${i.id}`}
            className="group flex items-start gap-3 py-4 outline-none transition-colors duration-150 hover:bg-flute/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
          >
            <IconDot id={i.id} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2 font-subheading text-base sm:text-lg">
                {i.name}
                <ArrowUpRight
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-slate transition-[translate] duration-200 ease-out-strong group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                />
              </span>
              <span className="mt-0.5 line-clamp-2 block text-sm text-slate">{i.line}</span>
            </span>
          </Link>
        </li>
      ))}
    </Reveal>
  );
}
