import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { getIndustries } from "./industries";

/** Plain list of industries; each links to its anchor on /industries. */
export function IndustryLinks() {
  const industries = getIndustries();
  return (
    <Reveal as="ul" mode="stagger" className="grid border-t border-rule sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-10">
      {industries.map((i) => (
        <li key={i.id} className="border-b border-rule">
          <Link href={`/industries#${i.id}`} className="flex min-h-14 flex-col justify-center py-2 hover:bg-flute/60">
            <span className="font-subheading">{i.name}</span>
          </Link>
        </li>
      ))}
    </Reveal>
  );
}
