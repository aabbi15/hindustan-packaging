import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { categoryHref, getCategoryTree, subcategoryHref } from "@/lib/catalogue";
import { HomePhoto, isHomePhoto } from "./HomePhoto";

/** The six product categories, each with a photo of several of its products and its first few subcategories. */
export function CategoryTiles() {
  const categories = getCategoryTree();
  return (
    <Reveal as="ul" mode="stagger" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <li key={c.category_id} className="zoom-group flex flex-col overflow-hidden rounded-card border border-rule bg-board">
          {isHomePhoto(c.slug) ? (
            <HomePhoto photo={c.slug} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw" />
          ) : null}
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-subheading text-h3">
              <Link href={categoryHref(c)} className="link">
                {c.name}
              </Link>
            </h3>
            <ul className="mt-2 text-[0.9375rem]">
              {c.children.slice(0, 4).map((s) => (
                <li key={s.category_id}>
                  <Link href={subcategoryHref(c, s)} className="link flex min-h-11 items-center text-slate hover:text-ink">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </Reveal>
  );
}
