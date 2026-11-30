import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/primitives";
import { categoryHref, getCategoryTree } from "@/lib/catalogue";
import { site, telHref } from "@/lib/site";

const COMPANY_LINKS = [
  { label: "Custom boxes", href: "/custom-packaging" },
  { label: "How ordering works", href: "/how-we-work" },
  { label: "Industries", href: "/industries" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Request a quote", href: "/quote" },
];

export function SiteFooter() {
  const categories = getCategoryTree();
  return (
    <footer className="on-ink bg-ink pb-24 text-bone lg:pb-0">
      <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4 lg:py-20">
        <div className="space-y-4">
          <Logo variant="stacked" tone="reversed" />
          <p className="max-w-[36ch] text-[0.9375rem] text-bone/75">{site.description}</p>
        </div>

        <div>
          <h2 className="font-subheading text-lg">Products</h2>
          <ul className="mt-3 space-y-1.5 text-[0.9375rem]">
            {categories.map((c) => (
              <li key={c.category_id}>
                <Link href={categoryHref(c)} className="inline-block py-0.5 text-bone/80 hover:text-lime hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-subheading text-lg">Company</h2>
          <ul className="mt-3 space-y-1.5 text-[0.9375rem]">
            {COMPANY_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-block py-0.5 text-bone/80 hover:text-lime hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-subheading text-lg">Contact</h2>
          <address className="mt-3 space-y-1.5 text-[0.9375rem] not-italic text-bone/80">
            {site.address ? <p>{site.address}</p> : null}
            {site.phone ? (
              <p>
                <a href={telHref(site.phone)} className="hover:text-lime hover:underline">
                  {site.phone}
                </a>
              </p>
            ) : null}
            {site.email ? (
              <p>
                <a href={`mailto:${site.email}`} className="hover:text-lime hover:underline">
                  {site.email}
                </a>
              </p>
            ) : null}
            <p>
              <Link href="/contact" className="hover:text-lime hover:underline">
                All contact details
              </Link>
            </p>
          </address>
        </div>
      </Container>
      <div className="border-t border-bone/15">
        <Container className="flex flex-col gap-2 py-5 text-sm text-bone/60 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <p>Specifications are as listed by our supply partners and confirmed at quotation.</p>
        </Container>
      </div>
    </footer>
  );
}
