import { categoryHref, getCategoryBySlug, getSubcategory, subcategoryHref } from "@/lib/catalogue";

type Target = { category: string; subcategory?: string };

type IndustrySource = {
  id: string;
  name: string;
  /** One factual line on typical packaging needs. */
  line: string;
  targets: Target[];
};

const SOURCES: IndustrySource[] = [
  {
    id: "pharmaceutical",
    name: "Pharmaceutical",
    line: "Outer cartons and shippers for medicines and devices, with dividers to keep units apart in transit.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "printed-corrugated-boxes" },
    ],
  },
  {
    id: "fmcg",
    name: "FMCG",
    line: "Master cartons for packed goods moving from factory to warehouse, and shelf-ready boxes for the shop floor.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
      { category: "shipping-corrugated-boxes", subcategory: "printed-corrugated-boxes" },
      { category: "industrial-retail-packaging", subcategory: "retail-display" },
    ],
  },
  {
    id: "textile",
    name: "Textile",
    line: "Larger cartons for garments and fabric rolls, cut to the size of the pack and the pallet.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
      { category: "industrial-retail-packaging", subcategory: "corrugated-sheets-rolls" },
    ],
  },
  {
    id: "engineering",
    name: "Engineering",
    line: "Heavy-duty cartons and partitions for parts, tools and machine components that must not move or touch.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "industrial-retail-packaging", subcategory: "corrugated-sheets-rolls" },
    ],
  },
  {
    id: "food-and-beverage",
    name: "Food and beverage",
    line: "Shipping cartons for bottles, cans and packed food, with partitions where units must not touch.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "printed-corrugated-boxes" },
    ],
  },
  {
    id: "chemical",
    name: "Chemical",
    line: "Outer cartons for packed containers, sized to the pack and built for the load.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "electronics",
    name: "Electronics",
    line: "Fitted cartons and inserts that hold devices and components in place.",
    targets: [
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "ecommerce-courier-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "automotive",
    name: "Automotive",
    line: "Cartons and dividers for parts and spares, from small fittings to heavy components.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "industrial-retail-packaging", subcategory: "corrugated-sheets-rolls" },
    ],
  },
  {
    id: "ceramic",
    name: "Ceramic",
    line: "Boxes with partitions that keep tiles, crockery and sanitaryware from touching in transit.",
    targets: [
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
    ],
  },
  {
    id: "glass",
    name: "Glass",
    line: "Cartons with bottle partitions that separate each glass item.",
    targets: [
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "e-commerce",
    name: "E-commerce",
    line: "Courier and mailer boxes sized to the product, printed with your brand if you want.",
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "ecommerce-courier-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "printed-corrugated-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "food-service",
    name: "Food service",
    line: "Cups, lids, bowls, food boxes, bags and wraps for cafés, restaurants, bakeries and takeaway.",
    targets: [
      { category: "cups-beverage-packaging" },
      { category: "food-packaging" },
      { category: "paper-bags-pouches" },
      { category: "food-service-essentials" },
    ],
  },
];

export type Industry = {
  id: string;
  name: string;
  line: string;
  links: { label: string; href: string }[];
};

/** Industries with links resolved against the live catalogue tree. Targets that no longer exist are dropped. */
export function getIndustries(): Industry[] {
  return SOURCES.map((s) => ({
    id: s.id,
    name: s.name,
    line: s.line,
    links: s.targets.flatMap((t) => {
      if (t.subcategory) {
        const hit = getSubcategory(t.category, t.subcategory);
        return hit ? [{ label: hit.subcategory.name, href: subcategoryHref(hit.category, hit.subcategory) }] : [];
      }
      const category = getCategoryBySlug(t.category);
      return category ? [{ label: category.name, href: categoryHref(category) }] : [];
    }),
  }));
}
