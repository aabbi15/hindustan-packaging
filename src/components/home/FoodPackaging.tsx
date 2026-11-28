import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Section } from "@/components/ui/primitives";
import { categoryHref, getCategoryTree, getProductsInSubcategory, subcategoryHref } from "@/lib/catalogue";
import { HomePhoto, isHomePhoto } from "./HomePhoto";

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
        <Reveal className="mb-8 flex flex-col gap-4 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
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
        </Reveal>

        <Reveal as="ul" mode="stagger" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {food.children.map((s) => {
            const count = getProductsInSubcategory(s.category_id).length;
            return (
              <li key={s.category_id} className="zoom-group flex flex-col overflow-hidden rounded-card border border-rule bg-bone">
                {isHomePhoto(s.slug) ? (
                  <HomePhoto photo={s.slug} sizes="(min-width: 1024px) 30vw, (min-width: 768px) 30vw, 46vw" />
                ) : null}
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
        </Reveal>
      </Container>
    </Section>
  );
}
