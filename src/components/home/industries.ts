import { getPost } from "@/lib/blog";
import { categoryHref, getCategoryBySlug, getProductBySlug, getSubcategory, productHref, subcategoryHref, type Media } from "@/lib/catalogue";

type Target = { category: string; subcategory?: string };

type IndustrySource = {
  id: string;
  name: string;
  /** One factual line on typical packaging needs. */
  line: string;
  /** Photo in public/images/industries/. */
  image: { file: string; alt: string };
  /** What this industry usually asks for in a box. Plain, checkable statements only. */
  needs: string[];
  /** Product slugs to show as examples, best first. */
  products: string[];
  /** Blog post slugs, best first. The first one that is live is shown. */
  posts: string[];
  targets: Target[];
};

const SOURCES: IndustrySource[] = [
  {
    id: "pharmaceutical",
    name: "Pharmaceutical",
    line: "Outer cartons and shippers for medicines and devices, with dividers to keep units apart in transit.",
    image: { file: "pharmaceutical.jpg", alt: "Kraft corrugated display carton with a divider grid holding white medicine bottles, beside sealed cartons and a fitted insert" },
    needs: ["Dividers that keep bottles, vials and strips from touching", "Cartons cut to the pack size so nothing shifts in transit", "Outer cartons printed with your branding and handling marks"],
    products: ["corrugated-partition-and-divider", "protective-corrugated-insert", "printed-corrugated-box"],
    posts: ["fitted-inserts-for-electronics-and-fragile-devices", "how-to-measure-a-box-internal-dimensions"],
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
    image: { file: "fmcg.jpg", alt: "Corrugated shelf-ready tray holding food pouches and jars, with a roll of corrugated board and partitions behind" },
    needs: ["Master cartons sized to the pack count and the pallet", "Shelf-ready trays that go from carton to shelf", "Print for your brand and handling marks"],
    products: ["shelf-ready-packaging", "regular-slotted-container-rsc", "printed-corrugated-box"],
    posts: ["rsc-hsc-fol-corrugated-box-styles", "3-ply-5-ply-7-ply-corrugated-boxes"],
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
    image: { file: "textile.jpg", alt: "Open kraft corrugated carton holding folded garments, next to a roll of woven fabric and a large flat carton" },
    needs: ["Larger cartons cut to the folded pack or the roll length", "Board strength that matches the weight stacked on a pallet", "Sheets and rolls to wrap or separate layers"],
    products: ["full-overlap-slotted-box-fol", "heavy-duty-industrial-corrugated-box", "corrugated-sheet"],
    posts: ["3-ply-5-ply-7-ply-corrugated-boxes", "how-to-measure-a-box-internal-dimensions"],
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
    image: { file: "engineering.jpg", alt: "Heavy-duty kraft corrugated carton open with steel gears and bolts in separate compartments, and a strapped carton beside it" },
    needs: ["Heavy-duty 5-ply or 7-ply board for dense parts", "Partitions so parts do not touch or scratch", "Cartons that take strapping and stack on a pallet"],
    products: ["heavy-duty-industrial-corrugated-box", "corrugated-partition-and-divider", "corrugated-sheet"],
    posts: ["corrugated-boxes-for-heavy-parts-and-machinery", "3-ply-5-ply-7-ply-corrugated-boxes"],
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
    image: { file: "food-and-beverage.jpg", alt: "Kraft corrugated carton with a partition grid holding juice bottles and cans in rows, beside a sealed carton" },
    needs: ["Bottle and can partitions so units do not touch", "Outer cartons printed with your brand for distributors and retail", "Board strength for stacked pallets"],
    products: ["bottle-partition", "regular-slotted-container-rsc", "printed-corrugated-box"],
    posts: ["packing-glass-bottles-and-jars-in-corrugated-boxes", "3-ply-5-ply-7-ply-corrugated-boxes"],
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
    image: { file: "chemical.jpg", alt: "Sealed kraft carton next to an open corrugated carton with dividers holding white plastic containers and jerrycans" },
    needs: ["Cartons built for the weight of packed containers", "A snug fit, with dividers for smaller bottles", "Hazardous goods have transport rules of their own: confirm them before ordering"],
    products: ["heavy-duty-industrial-corrugated-box", "full-overlap-slotted-box-fol", "regular-slotted-container-rsc"],
    posts: ["corrugated-boxes-for-heavy-parts-and-machinery", "3-ply-5-ply-7-ply-corrugated-boxes"],
    targets: [
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "electronics",
    name: "Electronics",
    line: "Fitted cartons and inserts that hold devices and components in place.",
    image: { file: "electronics.jpg", alt: "Open kraft corrugated box with a fitted insert holding a tablet and charger, beside a closed mailer carton" },
    needs: ["Die-cut inserts that hold the device in place", "Right-sized mailer cartons with no loose space", "Plain or printed outer boxes"],
    products: ["protective-corrugated-insert", "corrugated-mailer-box", "die-cut-corrugated-box"],
    posts: ["fitted-inserts-for-electronics-and-fragile-devices", "courier-boxes-for-online-sellers"],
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
    image: { file: "automotive.jpg", alt: "Kraft corrugated carton with dividers holding an oil filter, brake disc and spark plugs, beside a sealed carton" },
    needs: ["Heavy cartons for parts and spares", "Dividers for small fittings so they sort and do not scratch", "Sheets and rolls to wrap and cushion"],
    products: ["heavy-duty-industrial-corrugated-box", "corrugated-partition-and-divider", "single-face-corrugated-roll"],
    posts: ["corrugated-boxes-for-heavy-parts-and-machinery", "rsc-hsc-fol-corrugated-box-styles"],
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
    image: { file: "ceramic.jpg", alt: "Corrugated partition grid holding white mugs, plates in a display carton, a stack of tiles and a sealed carton" },
    needs: ["Cell partitions so each piece sits in its own slot", "Heavy-duty board for the weight of tiles and crockery", "Pads to protect edges and corners"],
    products: ["corrugated-partition-and-divider", "heavy-duty-industrial-corrugated-box", "protective-corrugated-insert"],
    posts: ["packing-ceramics-tiles-and-crockery", "3-ply-5-ply-7-ply-corrugated-boxes"],
    targets: [
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "heavy-duty-industrial-boxes" },
    ],
  },
  {
    id: "glass",
    name: "Glass",
    line: "Cartons with bottle partitions that separate each glass item.",
    image: { file: "glass.jpg", alt: "Kraft corrugated carton with a full-height partition grid holding clear glass tumblers, beside a sealed carton" },
    needs: ["Full-height partitions that separate each bottle or jar", "A snug fit so items cannot move", "Board strong enough to stack"],
    products: ["bottle-partition", "regular-slotted-container-rsc", "protective-corrugated-insert"],
    posts: ["packing-glass-bottles-and-jars-in-corrugated-boxes", "how-to-measure-a-box-internal-dimensions"],
    targets: [
      { category: "industrial-retail-packaging", subcategory: "partitions-inserts" },
      { category: "shipping-corrugated-boxes", subcategory: "standard-box-styles" },
    ],
  },
  {
    id: "e-commerce",
    name: "E-commerce",
    line: "Courier and mailer boxes sized to the product, printed with your brand if you want.",
    image: { file: "e-commerce.jpg", alt: "Kraft fold-lock mailer boxes stacked, next to an open mailer holding a folded t-shirt" },
    needs: ["Mailer and courier boxes sized to the product", "Your brand printed on the box", "Right-sized boxes, so you do not pay to ship empty space"],
    products: ["corrugated-mailer-box", "corrugated-shipping-box", "printed-corrugated-box"],
    posts: ["courier-boxes-for-online-sellers", "how-to-measure-a-box-internal-dimensions"],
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
    image: { file: "food-service.jpg", alt: "Kraft takeaway boxes, a pizza box, paper bowls with lids and a paper food tray grouped together" },
    needs: ["Cups, lids, sleeves and carriers that match each other", "Boxes in the right size for each item on the menu", "Printing on selected items: ask when you request a quote"],
    products: ["paper-cup", "pizza-box", "burger-box"],
    posts: ["single-double-ripple-wall-paper-cups", "pizza-box-sizes"],
    targets: [
      { category: "cups-beverage-packaging" },
      { category: "food-packaging" },
      { category: "paper-bags-pouches" },
      { category: "food-service-essentials" },
    ],
  },
];

export type IndustryProduct = { name: string; href: string; media: Media[] };

export type Industry = {
  id: string;
  name: string;
  line: string;
  image: { src: string; alt: string };
  needs: string[];
  products: IndustryProduct[];
  /** First guide for this industry that is already published. Null if none are live yet. */
  post: { title: string; href: string } | null;
  links: { label: string; href: string }[];
};

/** Industries with products, guide and links resolved against the live catalogue and blog. Anything missing is dropped. */
export function getIndustries(): Industry[] {
  return SOURCES.map((s) => {
    const post = s.posts.map((slug) => getPost(slug)).find((p) => p !== null) ?? null;
    return {
      id: s.id,
      name: s.name,
      line: s.line,
      image: { src: `/images/industries/${s.image.file}`, alt: s.image.alt },
      needs: s.needs,
      products: s.products.flatMap((slug) => {
        const p = getProductBySlug(slug);
        return p ? [{ name: p.product_name, href: productHref(p), media: p.media }] : [];
      }),
      post: post ? { title: post.title, href: `/blog/${post.slug}` } : null,
      links: s.targets.flatMap((t) => {
        if (t.subcategory) {
          const hit = getSubcategory(t.category, t.subcategory);
          return hit ? [{ label: hit.subcategory.name, href: subcategoryHref(hit.category, hit.subcategory) }] : [];
        }
        const category = getCategoryBySlug(t.category);
        return category ? [{ label: category.name, href: categoryHref(category) }] : [];
      }),
    };
  });
}
