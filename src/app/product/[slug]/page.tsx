import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToEnquiry } from "@/components/catalogue/AddToEnquiry";
import { ConfigureBoxPanel } from "@/components/catalogue/ConfigureBoxPanel";
import { categoryPhotoKey, ProductCard, ProductGrid } from "@/components/catalogue/ProductCard";
import { HomePhoto } from "@/components/home/HomePhoto";
import { ProductGallery } from "@/components/catalogue/ProductImage";
import { SelectedSpecs } from "@/components/catalogue/SelectedSpecs";
import { SpecTable } from "@/components/catalogue/SpecTable";
import { VariantProvider } from "@/components/catalogue/VariantProvider";
import { VariantSelector } from "@/components/catalogue/VariantSelector";
import { Badge, Breadcrumbs, Container } from "@/components/ui/primitives";
import {
  categoryHref,
  getAllProducts,
  getPrimaryPlacement,
  getProductBySlug,
  getProductsInSubcategory,
  getRelatedProducts,
  productHref,
  subcategoryHref,
  toPublicProduct,
} from "@/lib/catalogue";
import { humanize, optionSummary, variantNoun } from "@/lib/catalogue-ui/format";
import { getSpecFields } from "@/lib/catalogue-ui/specs";
import { site } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const CORRUGATED_CATEGORIES = ["CAT-SHIPPING", "CAT-INDUSTRIAL"];

export function generateStaticParams() {
  return getAllProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return {};
  const summary = optionSummary(toPublicProduct(product));
  const description = [product.short_description, summary ? `${summary}.` : null, "View specs and request a quote."]
    .filter(Boolean)
    .join(" ");
  return {
    title: `${product.product_name} — sizes and specs`,
    description,
    alternates: { canonical: productHref(product) },
    openGraph: { title: product.product_name, description, url: productHref(product) },
  };
}

function jsonLdScript(data: unknown) {
  // Escape "<" so catalogue text can never close the script tag.
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const found = getProductBySlug(slug);
  if (!found) notFound();

  const product = toPublicProduct(found);
  const placement = getPrimaryPlacement(found);
  const variants = product.variants;

  const requested = Array.isArray(query.v) ? query.v[0] : query.v;
  const initialVariantId = (variants.find((v) => v.variant_id === requested) ?? variants[0])?.variant_id ?? null;

  const related = getRelatedProducts(found).map(toPublicProduct);
  const relatedIds = new Set(related.map((p) => p.product_id));
  const moreInSubcategory = placement
    ? getProductsInSubcategory(placement.subcategory.category_id)
        .filter((p) => p.product_id !== product.product_id && !relatedIds.has(p.product_id))
        .slice(0, 4)
        .map(toPublicProduct)
    : [];

  const hasPacking = getSpecFields(variants).some((f) => f.key === "pack_quantity");
  const isMadeToOrderBox = product.is_customisable && CORRUGATED_CATEGORIES.includes(product.category.category_id);
  const showConfigurePanel = isMadeToOrderBox;
  const showEnquiryForm = !(isMadeToOrderBox && variants.length === 0);

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    ...(placement
      ? [
          { label: placement.category.name, href: categoryHref(placement.category) },
          { label: placement.subcategory.name, href: subcategoryHref(placement.category, placement.subcategory) },
        ]
      : []),
    { label: product.product_name },
  ];

  // Structured data
  const absolute = (path: string) => new URL(path, site.url).toString();
  const specFields = getSpecFields(variants).filter((f) => f.key !== "notes" && f.key !== "moq");
  const additionalProperty = specFields.flatMap((f) => {
    const values = [...new Set(variants.map((v) => f.value(v)).filter((v): v is string => Boolean(v)))].slice(0, 12);
    return values.length ? [{ "@type": "PropertyValue", name: f.label, value: values.join(", ") }] : [];
  });
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.product_name,
    description: product.short_description ?? product.long_description ?? undefined,
    url: absolute(productHref(product)),
    category: placement ? `${placement.category.name} > ${placement.subcategory.name}` : undefined,
    material: product.material_family ? humanize(product.material_family) : undefined,
    brand: { "@type": "Brand", name: product.brand_or_range ?? site.name },
    manufacturer: { "@type": "Organization", name: site.name },
    additionalProperty: additionalProperty.length ? additionalProperty : undefined,
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: absolute(c.href ?? productHref(product)),
    })),
  };

  return (
    <Container className="pt-6 pb-28 lg:pt-8 lg:pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(productLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbLd)} />

      <Breadcrumbs items={crumbs} />

      <VariantProvider key={product.product_id} variants={variants} initialVariantId={initialVariantId}>
        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 xl:col-span-7">
            {product.media.length > 0 ? (
              <ProductGallery media={product.media} name={product.product_name} />
            ) : categoryPhotoKey(product) ? (
              <HomePhoto
                photo={categoryPhotoKey(product)!}
                ratio="aspect-[3/2] sm:aspect-[4/3] lg:aspect-square xl:aspect-[4/3]"
                className="rounded-card border border-rule"
                sizes="(min-width: 1280px) 58vw, (min-width: 1024px) 50vw, 100vw"
              />
            ) : null}
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-6 xl:col-span-5">
            <header className="space-y-3">
              <h1 className="font-heading text-h1 break-words">{product.product_name}</h1>
              {product.short_description ? <p className="max-w-[60ch] text-lg text-slate">{product.short_description}</p> : null}
              {product.material_family || product.food_contact_status === "confirmed" ? (
                <div className="flex flex-wrap gap-2">
                  {product.material_family ? <Badge>{humanize(product.material_family)}</Badge> : null}
                  {product.food_contact_status === "confirmed" ? <Badge>Food contact confirmed</Badge> : null}
                </div>
              ) : null}
            </header>

            {variants.length > 0 ? (
              <>
                <VariantSelector />
                <SelectedSpecs />
              </>
            ) : null}

            {showEnquiryForm ? (
              <AddToEnquiry
                productId={product.product_id}
                productName={product.product_name}
                productSlug={product.slug}
                hasVariants={variants.length > 0}
              />
            ) : null}

            {showConfigurePanel ? <ConfigureBoxPanel slug={product.slug} variants={variants} /> : null}

            {product.is_customisable && !showConfigurePanel ? (
              <p className="text-[0.9375rem] text-slate">
                Need a different size or print? Mention it when you request a quote and we will advise.
              </p>
            ) : null}
          </div>
        </div>

        {product.long_description ? (
          <section aria-labelledby="about-product" className="mt-12 lg:mt-16">
            <h2 id="about-product" className="font-heading text-h2">
              About this product
            </h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line">{product.long_description}</p>
          </section>
        ) : null}

        {variants.length > 0 && getSpecFields(variants).length > 0 ? (
          <section aria-labelledby="specifications" className="mt-12 lg:mt-16">
            <h2 id="specifications" className="font-heading text-h2">
              Specifications
            </h2>
            <p className="mt-2 mb-4 max-w-[68ch] text-slate">
              {variants.length > 1 ? `Choose a row to select that ${variantNoun(variants)}. ` : ""}
              {hasPacking ? "Packing is how the product is packed, not a minimum order." : ""}
            </p>
            <SpecTable productName={product.product_name} />
          </section>
        ) : null}
      </VariantProvider>

      {related.length > 0 ? (
        <section aria-labelledby="compatible" className="mt-12 lg:mt-16">
          <h2 id="compatible" className="font-heading text-h2">
            Compatible products
          </h2>
          <p className="mt-2 mb-4 text-slate">Lids, accessories and matching items for this product.</p>
          <ProductGrid>
            {related.map((p) => (
              <ProductCard key={p.product_id} product={p} />
            ))}
          </ProductGrid>
        </section>
      ) : null}

      {moreInSubcategory.length > 0 && placement ? (
        <section aria-labelledby="more-in" className="mt-12 lg:mt-16">
          <h2 id="more-in" className="font-heading text-h2">
            More {placement.subcategory.name.toLowerCase()}
          </h2>
          <div className="mt-4">
            <ProductGrid>
              {moreInSubcategory.map((p) => (
                <ProductCard key={p.product_id} product={p} />
              ))}
            </ProductGrid>
          </div>
        </section>
      ) : null}
    </Container>
  );
}
