# Image directory

Two places hold images. Only the first is published.

## Our images: `public/images/`

```
public/images/
  hero/         home-desktop.jpg, home-mobile.jpg
  brand/        logo files, social marks
  industries/   one image per industry page
  process/      how-we-work photos
  about/        plant, team, machines
  social/       share images
  products/<category>/<subcategory>/
```

The `products/` folders match the catalogue taxonomy (6 categories, 28 subcategories), created from `src/generated/catalogue.json`.
Name files `<product-slug>_<view>.webp`, for example `corrugated-mailer-box_01.webp`, so a file can be matched to its product page.
Only put images here that we shot, paid for or generated ourselves.

## Reference photos: `assets/reference/schmancy/`

2,418 product photos from the scraped schmancy.in catalogue, sorted into the same category folders, with `index.json` (title, SKU, sizes, source URL).
They are for studying framing, lighting and naming. They sit outside `public/`, are git-ignored, and must not be used on the site.

## Commands

```bash
node scripts/build-image-library.mjs          # rebuild folders and the reference index
node scripts/image-search.mjs burger box      # search both libraries
node scripts/image-search.mjs pizza --own     # only our published images
```

## Matches to our products

`assets/reference/matches/<category>/<subcategory>/<product-slug>/` holds the best reference photos for each of our products, numbered best first (`01_...`, `02-branded_...` for ones with a watermark or third-party label).
`data/images/matches.json` records, for every one of our 100 products, the status (`matched`, `partial` or `none`), the chosen files, why each was chosen and what to shoot if nothing fits.
`docs/IMAGE-SHOTLIST.md` lists every product that still needs a photo.

## Photos on the live site

Product photos are listed in `data/catalogue/media.csv` and shown on product cards and the product page (`ProductThumb`, `ProductGallery`).
The files sit in `public/images/products/<category>/<subcategory>/<product-slug>_<NN>.<ext>`.

Every photo copied from the scraped catalogue has `rights_status = permission_pending`. They are another business's pictures, so get written permission or replace them with our own before launch.
To find them all: `rg permission_pending data/catalogue/media.csv`.

## Adding products and photos

`npm run catalogue` regenerates `data/catalogue/*.csv` from the source document, so manual rows go in `data/additions/*.csv` (same headers). `scripts/apply-additions.mjs` appends them after the extract step and before validation.

### Supplier photos (Pappco)

Photos from the supplier's website (`source` = "Photo from pappcoindia.com (supplier website)") carry a faint tiled "Pappco Greenware" watermark in the image. It has been left as is. Customer-branded shots (other businesses' printed boxes), hand-held shots, bagasse, wood and all-plastic products were left out. These photos also have `rights_status = permission_pending`.
