import Link from "next/link";
import { IllustrationMat } from "@/components/catalogue/ProductIllustration";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Section } from "@/components/ui/primitives";
import { categoryHref, getCategoryTree, getProductsInSubcategory, subcategoryHref } from "@/lib/catalogue";
import type { IllustrationKind } from "@/lib/catalogue-ui/illustration-kind";

const ART: Record<string, IllustrationKind> = {
  "takeaway-restaurant": "takeaway",
  "pizza-fast-food": "pizza_box",
  "bakery-desserts": "clamshell",
  "bowls-tubs-containers": "bowl",
  "trays-food-holders": "tray",
  "asian-specialty-food": "takeaway",
};

const BLURB: Record<string, string> = {
  "takeaway-restaurant": "Meal, lunch, burger and sandwich boxes, and food pails.",
  "pizza-fast-food": "Pizza boxes by inch size, and garlic-bread boxes.",
  "bakery-desserts": "Cake, pastry, macaron and muffin boxes, and ice-cream cups.",
  "bowls-tubs-containers": "Salad bowls, paper bowls, kraft tubs and sauce cups, with lids.",
  "trays-food-holders": "Snack plates, paper and boat trays, and meal holders.",
  "asian-specialty-food": "Noodle, biryani and roll boxes, and sushi tubes.",
};

/** Food packaging entry points. Counts come from the live catalogue; blurbs name only families that exist in it. */
export function FoodPackaging() {
  const food = getCategoryTree().find((c) => c.slug === "food-packaging");
  const cups = getCategoryTree().find((c) => c.slug === "cups-beverage-packaging");
  const bags = getCategoryTree().find((c) => c.slug === "paper-bags-pouches");
  if (!food) return null;

  return (
    <Section id="food-packaging" aria-labelledby="food-title" className="border-y border-rule bg-board">
      <Container>
        <div className="mb-8 flex flex-col gap-4 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[60ch] space-y-3">
            <h2 id="food-title" className="font-heading text-h2">
              Food packaging for restaurants, bakeries and cloud kitchens
            </h2>
            <p className="text-slate">
              Boxes, bowls, trays and containers for hot and cold food, in the sizes food businesses order most.
              Cups, lids and bags to go with them are{" "}
              {cups ? (
                <Link href={categoryHref(cups)} className="link">
                  in drinks packaging
                </Link>
              ) : (
                "in drinks packaging"
              )}{" "}
              and{" "}
              {bags ? (
                <Link href={categoryHref(bags)} className="link">
                  paper bags
                </Link>
              ) : (
                "paper bags"
              )}
              .
            </p>
          </div>
          <ButtonLink href={categoryHref(food)} variant="secondary" size="lg" className="self-start">
            All food packaging
          </ButtonLink>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {food.children.map((s) => {
            const count = getProductsInSubcategory(s.category_id).length;
            return (
              <li key={s.category_id} className="flex flex-col overflow-hidden rounded-card border border-rule bg-bone">
                <IllustrationMat kind={ART[s.slug] ?? "takeaway"} className="rounded-none" />
                <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
                  <h3 className="font-subheading text-base sm:text-lg">
                    <Link href={subcategoryHref(food, s)} className="link">
                      {s.name}
                    </Link>
                  </h3>
                  <p className="hidden text-[0.9375rem] text-slate sm:block">{BLURB[s.slug] ?? s.description}</p>
                  {count ? (
                    <p className="mt-auto pt-1 text-sm font-medium tabular-nums">
                      {count} {count === 1 ? "product" : "products"}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
