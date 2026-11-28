import { categoryHref, getCategoryTree, subcategoryHref } from "@/lib/catalogue";
import { site } from "@/lib/site";
import { HeaderClient, type NavCategory } from "./HeaderClient";

export function SiteHeader() {
  const categories: NavCategory[] = getCategoryTree().map((c) => ({
    name: c.name,
    href: categoryHref(c),
    description: c.description,
    children: c.children.map((s) => ({ name: s.name, href: subcategoryHref(c, s) })),
  }));

  return (
    <header className="header-shadow sticky top-0 z-40 border-b border-rule bg-bone/95 backdrop-blur supports-[backdrop-filter]:bg-bone/85">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-lime focus:px-3 focus:py-2 focus:font-semibold"
      >
        Skip to content
      </a>
      <HeaderClient categories={categories} phone={site.phone} />
    </header>
  );
}
