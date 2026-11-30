// Blog topic hubs. Each is a landing page at /blog/category/<slug> that links to its posts, so related posts
// reinforce each other (hub and spoke). Add a category here before using it in a post's frontmatter.

export type BlogCategory = {
  slug: string;
  name: string;
  /** Used as the hub page's intro and meta description. */
  description: string;
  /** Which product page the hub points buyers to. */
  shopHref: string;
  shopLabel: string;
};

export const BLOG_CATEGORIES: BlogCategory[] = [
  {
    slug: "custom-boxes",
    name: "Custom boxes and sizing",
    description:
      "How to measure, specify and order corrugated boxes made to your size: internal dimensions, ply, box styles and printing.",
    shopHref: "/custom-packaging",
    shopLabel: "Draw your box",
  },
  {
    slug: "ecommerce-packaging",
    name: "E-commerce packaging",
    description:
      "Courier boxes, mailers and protective packaging for online sellers: how to choose, size and order them.",
    shopHref: "/products/shipping-corrugated-boxes/ecommerce-courier-boxes",
    shopLabel: "E-commerce boxes",
  },
  {
    slug: "food-packaging",
    name: "Food packaging",
    description:
      "Boxes, cups, bowls and bags for restaurants, bakeries and cloud kitchens: sizes, materials and what to order.",
    shopHref: "/products/food-packaging",
    shopLabel: "Food packaging",
  },
  {
    slug: "buying-guides",
    name: "Buying guides",
    description: "Plain-language guides to ordering packaging: what to ask for, what to send and what affects the quote.",
    shopHref: "/products",
    shopLabel: "Browse products",
  },
];

export function getBlogCategory(slug: string) {
  return BLOG_CATEGORIES.find((c) => c.slug === slug);
}
