import Link from "next/link";
import { categoryHref, getCategoryTree, subcategoryHref } from "@/lib/catalogue";
import { CategoryArt } from "./CategoryArt";

/** The six product categories, each with a flat illustration and its first few subcategories. */
export function CategoryTiles() {
  const categories = getCategoryTree();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <li key={c.category_id} className="flex flex-col overflow-hidden rounded-card border border-rule bg-board">
          <div className="bg-flute px-6 pt-5">
            <CategoryArt slug={c.slug} className="mx-auto block h-auto w-full max-w-[17rem]" />
          </div>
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
    </ul>
  );
}
