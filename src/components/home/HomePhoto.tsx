import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Landing-page packaging photos: several styles from one range, shot together on a plain background.
 * Files are in `public/images/home/`. Add a new one here, then reference it by key.
 */
export const HOME_PHOTOS = {
  // Product categories
  "food-packaging": {
    src: "/images/home/cat-food-packaging-sage.jpg",
    alt: "Kraft takeaway boxes, a pizza box, paper bowls with lids and a paper food tray grouped together",
  },
  "cups-beverage-packaging": {
    src: "/images/home/cat-cups-beverage-packaging-sage.jpg",
    alt: "White, kraft and ripple paper cups with lids, a cup sleeve and a two-cup carrier",
  },
  "paper-bags-pouches": {
    src: "/images/home/cat-paper-bags-pouches-sage.jpg",
    alt: "Kraft and white paper shopping bags, takeaway bags, small pouches and a fries pouch in several sizes",
  },
  "food-service-essentials": {
    src: "/images/home/cat-food-service-essentials-sage.jpg",
    alt: "Paper straws, rolls of greaseproof and kraft wrapping paper, a sheet of labels and a cutlery pouch",
  },
  "shipping-corrugated-boxes": {
    src: "/images/home/cat-shipping-corrugated-boxes-sage.jpg",
    alt: "Corrugated shipping cartons in different sizes, one open, one small mailer and a stack of flat boxes",
  },
  "industrial-retail-packaging": {
    src: "/images/home/cat-industrial-retail-packaging-sage.jpg",
    alt: "A roll of corrugated board, flat corrugated sheets, a bottle partition, a protective insert and a counter display",
  },
  // Delivery boxes
  "mailer-boxes": {
    src: "/images/home/home-mailer-boxes-sage.jpg",
    alt: "Three kraft fold-lock mailer boxes stacked, next to an open mailer holding a folded t-shirt",
  },
  "shipping-cartons": {
    src: "/images/home/home-shipping-cartons-sage.jpg",
    alt: "A pile of corrugated shipping cartons in many sizes, sealed with brown tape",
  },
  "printed-boxes": {
    src: "/images/home/home-printed-boxes-sage.jpg",
    alt: "Corrugated boxes printed in dark green, cream and lime, one open to show the printed inside",
  },
  // Food packaging subcategories
  "takeaway-restaurant": {
    src: "/images/home/home-food-takeaway-sage.jpg",
    alt: "Kraft burger boxes, a food pail, a sandwich wedge box and a window lunch box",
  },
  "pizza-fast-food": {
    src: "/images/home/home-food-pizza-sage.jpg",
    alt: "White and kraft pizza boxes in several sizes, one open with a pizza, and a garlic bread box",
  },
  "bakery-desserts": {
    src: "/images/home/home-food-bakery-sage.jpg",
    alt: "A white cake box, window cupcake box, pastry box, macaron box and an ice-cream cup",
  },
  "bowls-tubs-containers": {
    src: "/images/home/home-food-bowls-sage.jpg",
    alt: "Kraft and white paper bowls and tubs with lids, a salad bowl and small sauce cups",
  },
  "trays-food-holders": {
    src: "/images/home/home-food-trays-sage.jpg",
    alt: "Stacked kraft boat trays, a paper snack plate, a paper tray and a pulp meal holder",
  },
  "asian-specialty-food": {
    src: "/images/home/home-food-asian-sage.jpg",
    alt: "Kraft noodle pails with wire handles, a biryani box, a roll box and a sushi tube",
  },
} as const;

export type HomePhotoKey = keyof typeof HOME_PHOTOS;

export function isHomePhoto(key: string): key is HomePhotoKey {
  return key in HOME_PHOTOS;
}

/** A photo that fills its box (4:3 unless `ratio` says otherwise). Pass `sizes` that match the layout so the browser picks a small file. */
export function HomePhoto({
  photo,
  sizes,
  className,
  ratio = "aspect-[4/3]",
  priority = false,
}: {
  photo: HomePhotoKey;
  sizes: string;
  className?: string;
  ratio?: string;
  priority?: boolean;
}) {
  const p = HOME_PHOTOS[photo];
  return (
    <div className={cn("relative overflow-hidden bg-[#a9b8a0]", ratio, className)}>
      <Image src={p.src} alt={p.alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
