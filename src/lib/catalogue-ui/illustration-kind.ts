export type IllustrationKind =
  | "cup"
  | "lid"
  | "sleeve"
  | "carrier"
  | "bowl"
  | "tub"
  | "takeaway"
  | "clamshell"
  | "pizza_box"
  | "mailer"
  | "carton"
  | "bag"
  | "shopping_bag"
  | "pouch"
  | "straw"
  | "tray"
  | "sheet"
  | "wrap"
  | "label";

/** First match wins, so specific words (sleeve, lid) come before the generic ones (cup, box). */
const RULES: Array<[RegExp, IllustrationKind]> = [
  [/sleeve/, "sleeve"],
  [/food_holder|meal_holder/, "tray"],
  [/carrier|holder/, "carrier"],
  [/straw/, "straw"],
  [/label|sticker|tag|tape/, "label"],
  [/pouch/, "pouch"],
  [/shopping|handle|d_cut|d-cut/, "shopping_bag"],
  [/bag/, "bag"],
  // "bowl_lid" is a lid; "bowl_with_lid" is still a bowl.
  [/^(?!.*with).*lid/, "lid"],
  [/bowl/, "bowl"],
  [/pizza|garlic|macaron/, "pizza_box"],
  [/mailer/, "mailer"],
  [/rsc|hsc|slotted|telescope/, "carton"],
  [/tub|snapit|sauce|ice_cream|ice-cream|container|dessert/, "tub"],
  [/noodle|pail|takeaway|take-away|sushi|biryani/, "takeaway"],
  [/burger|sandwich|clamshell|lunch|meal|cake|pastry|bakery|muffin|fries|roll_box|food_box/, "clamshell"],
  [/tray|boat|plate/, "tray"],
  [/butter|greaseproof|wrap|liner|ogr/, "wrap"],
  [/sheet|roll|partition|insert|divider/, "sheet"],
  [/cup/, "cup"],
];

/**
 * Pick a drawing from product_type, then the product slug, then the subcategory slug. Generic corrugated
 * product types (e.g. "corrugated_box") fall through to the slug so a mailer is drawn as a mailer.
 */
export function illustrationKind(
  productType: string | null | undefined,
  subcategorySlug?: string | null,
  productSlug?: string | null,
): IllustrationKind {
  for (const source of [productType, productSlug, subcategorySlug]) {
    const key = source?.toLowerCase().replace(/-/g, "_");
    if (!key) continue;
    const hit = RULES.find(([re]) => re.test(key));
    if (!hit) continue;
    // Handled carry bags are drawn with handles; flat SOS and non-handle bags are not.
    if (hit[1] === "bag" && productSlug && /(handle|carry|shopping|d-cut)/.test(productSlug) && !/non-handle/.test(productSlug)) {
      return "shopping_bag";
    }
    return hit[1];
  }
  return "carton";
}

const CATEGORY_KIND: Record<string, IllustrationKind> = {
  "CAT-FOOD": "takeaway",
  "CAT-CUPS": "cup",
  "CAT-BAGS": "shopping_bag",
  "CAT-ESSENTIALS": "straw",
  "CAT-SHIPPING": "carton",
  "CAT-INDUSTRIAL": "sheet",
};

export function categoryIllustrationKind(categoryId: string): IllustrationKind {
  return CATEGORY_KIND[categoryId] ?? "carton";
}
