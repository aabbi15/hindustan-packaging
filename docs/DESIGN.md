# Hindustan Packaging website — design document

Status: draft v2 · Owner: TBD · Last updated: 23 Nov 2026

This document defines the product, information architecture, visual system, responsive behaviour and build approach for the **Hindustan Packaging** (short form **HindPack**) B2B website. Hindustan Packaging manufactures and supplies corrugated boxes and paper-based packaging: food-service cups, bowls, boxes, bags, wraps and related items.

The repo and package are still named `quackpack`. That is the code name only and never appears in the UI.

---

## 1. How this document was produced

The direction comes from three agent skills, now vendored in `.cursor/skills/`, plus research on B2B manufacturer websites.

| Skill | Used for | Source |
|---|---|---|
| `frontend-design` | Visual direction grounded in the subject, typography, restraint, copy | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) |
| `ui-ux-pro-max` | Page pattern for the industry, UX rule priorities, responsive and touch rules, pre-delivery checklist | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| `web-design-guidelines` | Accessibility, forms and focus audit to run on every UI pull request | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) |

Research inputs:

- [Packaging company website: services and RFQ form](https://www.vasuyashii.com/blog/website-development-for-packaging-companies-service-pages-and-rfq-form). Covers technical product fields, explaining MOQ and cost factors, and conditional RFQ forms.
- [Request-a-quote forms that get answered](https://studioswing.agency/learn/request-a-quote-form/). Covers building credibility before the form, one-column layout, real labels and progressive disclosure.
- [RFQ path study of 150 manufacturer websites](https://www.chykalophia.com/insights/manufacturer-rfq-path-study-2026). Only 11 of the 150 sites promised a reply time, so stating one sets us apart cheaply.
- [Websites for corrugated box manufacturers](https://www.gullysales.com/industries/manufacturing/corrugated-box-manufacturers/website). Put ply, flute and location up front, and show real plant photography.
- `Unified_Paper_Packaging_Product_Catalogue_Expanded.docx` (repo root). This is the product content source: 20+ unified product families with specs.

The `ui-ux-pro-max` generator (`search.py "B2B industrial manufacturing packaging supplier" --design-system`) returned the **Trust & Authority + Conversion** pattern, which we adopt. Its generic navy-and-blue SaaS palette and Plus Jakarta Sans were rejected under `frontend-design`'s rule against templated defaults (see §5.6).

The brand identity (name, logo concept and the three core colours) comes from the client brief and is documented in §5.2 and §5.3. Where the brief sets a visual direction, it overrides the skills' defaults.

---

## 2. Audience and jobs to be done

| Audience | What they come to do | Device reality |
|---|---|---|
| Procurement / purchase managers (FMCG, e-commerce, pharma, industrial) | Check whether we make the box they need (ply, flute, size, print), then raise an RFQ | Desktop at work, phone for follow-ups |
| Food-service buyers (QSR chains, cloud kitchens, cafés, caterers) | Find cup, bowl and box sizes with capacity and dimensions, then order samples and bulk | **Mostly mobile** |
| Brand / D2C packaging leads | Custom printed mailers and food packaging; artwork and dieline questions | Desktop |
| Distributors / wholesalers | Full range, packing quantities, repeat orders | Mixed, WhatsApp-heavy |

What the site has to do: **turn a visitor into a quote-ready enquiry** with dimensions, quantity, material and print details, and show enough proof (plant, specs, process) that a buyer will share contact details.

### Success metrics

- RFQ submissions per 100 product-page visits, tracked separately for mobile and desktop.
- Share of RFQs that are quote-ready, meaning dimensions, quantity and location are all filled in.
- Median time to first reply, measured against the reply time the site promises.
- Core Web Vitals at p75 on mobile: LCP < 2.5 s, INP < 200 ms, CLS < 0.1.

---

## 3. Content inventory

The taxonomy is defined by `Website_Product_Taxonomy_and_Navigation_Guidelines.md`. The data follows `Product_Catalogue_Data_Schema_and_CSV_Guidelines.md`: CSV masters in `data/catalogue/` are built into `src/generated/catalogue.json` by `npm run catalogue`. Spec values are shown **exactly as the source prints them**. Unknown fields are omitted, never estimated.

| Category (navigation) | Subcategories |
|---|---|
| **Food Packaging** | Bakery & Desserts; Takeaway & Restaurant; Pizza & Fast Food; Asian & Specialty Food; Bowls, Tubs & Containers; Trays & Food Holders |
| **Cups & Beverage Packaging** | Paper Cups; Cup Lids; Coffee Sleeves; Cup Carriers & Holders |
| **Paper Bags & Pouches** | Shopping Bags; SOS & Flat Bags; Takeaway Bags; Paper Pouches |
| **Food Service Essentials** | Paper Straws; Butter & Greaseproof Paper; Food Wrapping; Labels & Stickers; Service Accessories |
| **Shipping & Corrugated Boxes** | E-commerce & Courier Boxes; Standard Box Styles; Heavy-Duty & Industrial Boxes; Moving & Storage Boxes; Printed Corrugated Boxes |
| **Industrial & Retail Packaging** | Corrugated Sheets & Rolls; Partitions & Inserts; Retail & Display; Industry Applications |

Corrugated families are mostly made to order. Box style is the product, ply is a variant, and flute and print are specifications collected in the enquiry, not separate products (taxonomy §8).

Supporting content (supplied by the client, never invented): plant photos, machine list, monthly capacity, certifications, client logos, lead times, MOQ rules, delivery regions and reply time.

---

## 4. Information architecture

```
/                                  Home
/products                          All six categories
/products/[category]               e.g. /products/shipping-corrugated-boxes
/products/[category]/[subcategory] Product-family cards + filters, e.g. /products/cups-beverage-packaging/paper-cups
/product/[slug]                    One page per product family (variant selector + spec table), e.g. /product/double-wall-paper-cup?v=<variant_id>
/custom-packaging                  Dieline builder + measuring, ply/flute, print and MOQ guidance (accepts ?style=)
/industries                        Per industry: photo, what it needs, 3 example products, one guide, quote CTA (#anchor per industry). Data in src/components/home/industries.ts
/how-we-work                       Process: enquiry → sample → approval → production → dispatch
/about                             What we make and how
/quote                             RFQ form (accepts ?product=<id or slug>&variant=&qty=)
/quote/thanks                      Confirmation with reference number + reply-time promise
/contact                           Addresses, map, phone, WhatsApp, email
/blog                              Guides index (paginated: /blog/page/[n]); see docs/BLOG.md
/blog/category/[category]          Topic hub per category (paginated)
/blog/[slug]                       Article: short-answer box, contents, FAQ, related links, quote CTA
/blog/feed.xml                     RSS feed
```

- The primary navigation has six items: **Products** (mega menu), **Custom packaging**, **Industries**, **Blog**, **About**, **Contact**, plus a persistent **Get a quote** button.
- The **enquiry list** works like a basket for quotes, not a checkout. Buyers add several product variants and quantities, then submit one RFQ. Typical orders mix items such as cups, lids and carriers, so this matters for B2B.
- Every product and variant has a deep-linkable URL. Selected variant and filters live in `searchParams` so links shared on WhatsApp reopen the same state.

---

## 5. Design direction

### 5.1 Concept: "the dieline"

The most characteristic object in box-making is the **dieline**, the flat drawing of a box before it is cut and folded. Solid lines mark cuts and dashed lines mark creases. Buyers recognise it, and it ties together our two jobs of standard sizes and made-to-size.

We spend our boldness in one place: an **interactive dieline in the home hero and on `/custom-packaging`**. The buyer types L × W × H, the flat regular slotted carton (RSC) dieline redraws in proportion with live dimension callouts, and "Get a quote for this size" carries the values into `/quote`. Everything else stays quiet: a disciplined grid, real product photography and clear spec tables.

The dieline and the logo tell the same story. The logo is the folded box, with H and P on its faces and a lime tape seal, and the hero is that box laid flat. When the hero folds into the isometric box, the brand mark explains itself (see §5.7).

### 5.2 Brand identity and logo

**Name.** The full name is **Hindustan Packaging**. The short form **HindPack** is used for the monogram lockup, app icon, social handles and box stamps.

**Mark.** A flat isometric shipping carton built on a 30° isometric grid. The left face carries a heavy geometric **H** and the right face a matching **P**, both following the faces' isometric angles and cut out in negative space. An acid-lime **tape strip** seals the top seam. There are no swooshes, gradients, bevels, shadows or mascots.

**Lockups.**

| Lockup | Composition | Where it's used |
|---|---|---|
| Primary stacked | Mark above `HINDUSTAN` / `PACKAGING`, flush, one heavy grotesk weight | About page, footer (desktop), print, trade-show material |
| Horizontal | Mark on the left, `HINDUSTAN PACKAGING` on one line | Desktop header (≥ 1024 px), email signature, invoices, OG images |
| Monogram | Mark above or beside `HindPack`, heavy and condensed | Mobile and tablet header, favicon/app icon (mark only), carton and tape printing |

**Responsive logo rules.**

- At ≥ 1280 px, use the horizontal lockup at 32–36 px tall.
- From 360 to 1279 px, use the monogram (mark + `HindPack`) at 28–32 px tall. At 360 px the full name doesn't fit next to the enquiry-list and menu buttons. At 1024–1279 px it doesn't fit next to the full desktop navigation.
- Below 160 px of available width, or at favicon and app-icon sizes, use the mark only.
- Minimum sizes are 24 px for the mark, 120 px wide for the monogram lockup and 180 px wide for the horizontal lockup.
- Clear space on every side equals the cap height of the H on the box face.
- The header logo links to `/` with `aria-label="Hindustan Packaging home"`. The SVG has `<title>Hindustan Packaging</title>`.

**Colour versions.**

| Version | Box / wordmark | Letters | Tape | Use |
|---|---|---|---|---|
| Positive | `ink` | `bone` cut-outs | `lime` | Default on `bone` and `board` |
| Reversed | `bone` | `ink` cut-outs | `lime` | Footer, dark CTA band, dark photography |
| One-colour | `ink` only, tape drawn as an outline | Cut-outs | Outline | Flexo printing on kraft cartons and tape. Lime prints muddy on brown board |

**Wordmark type.** The concept wordmark should be redrawn from **Archivo** at width 125 and weight 800–900, then outlined. That keeps the logo and the site's display type from the same family. All caps is allowed in the logo only. Site UI stays in sentence case.

**Production files.** Image-model outputs (for example from the Nano Banana prompts) are **concept references only**. Generated logos tend to have uneven isometric angles, wobbly letterforms and inexact hex values. Before launch, rebuild the mark as a hand-constructed SVG on an isometric grid and export:

```
public/brand/hp-mark.svg               mark only
public/brand/hp-lockup-horizontal.svg  mark + HINDUSTAN PACKAGING
public/brand/hp-lockup-stacked.svg     mark + HINDUSTAN / PACKAGING
public/brand/hp-monogram.svg           mark + HindPack
public/brand/*-reversed.svg            reversed versions
public/brand/*-1c.svg                  one-colour print versions
app/icon.svg                           favicon (mark only, positive)
app/apple-icon.png                     180 × 180, mark on bone with 12% padding
```

### 5.3 Palette

The three brand colours come from the logo brief. Supporting colours are named after materials on the factory floor.

| Token | Hex | Role |
|---|---|---|
| `bone` | `#F4F1EA` | **Brand.** Page background (warm paper-bone) |
| `ink` | `#0E0E0E` | **Brand.** Text, logo, dieline crease lines, primary outline |
| `lime` | `#D6FF3D` | **Brand.** The tape seal: primary button fill, selected states, enquiry-list badge, the hero tape strip. **Fill only, never text on a light background** |
| `lime-deep` | `#B8E01F` | Hover and pressed state for lime fills |
| `board` | `#FFFFFF` | Cards, tables, form fields |
| `slate` | `#55524B` | Secondary text and captions (warm grey, matches bone) |
| `kraft` | `#B5875A` | Material fills: the dieline board, illustration, image mats |
| `kraft-deep` | `#7A5232` | Small material accents and badges on light backgrounds |
| `flute` | `#E6DCCB` | Alternate section band and table zebra striping |
| `ok` / `ok-soft` | `#1A7F37` / `#E3F2E7` | Completed steps and reassurance ticks on the quote flow. White on `ok` is 5:1. Never a brand accent |
| `cut` | `#C8102E` | Dieline cut lines **and** error states, the two places "red" means stop |
| `rule` | `#DAD5CA` | Decorative dividers only |
| `control` | `#7D7A72` | Input, checkbox and select borders (≥ 3:1 non-text contrast) |

Measured contrast (WCAG 2.2):

| Pair | Ratio | Use |
|---|---|---|
| ink on bone / board | 17.1 / 19.3 | Body text ✔ |
| ink on lime / lime-deep | 16.8 / 12.6 | Primary button label ✔ |
| lime on ink | 16.8 | Lime text or links inside dark bands ✔ |
| slate on bone / board | 6.9 / 7.8 | Secondary text ✔ |
| kraft-deep on bone | 6.0 | Badges ✔ |
| ink on kraft / flute | 6.1 / 14.2 | Labels on material fills ✔ |
| cut on bone | 5.2 | Errors ✔ |
| control on board / bone | 4.3 / 3.8 | Field borders ✔ |
| lime on bone / board | 1.02 / 1.15 | ✘ Never for text, icons or thin lines on light backgrounds |

**How the accent works.**

- The **primary button** is a lime fill with ink text and a 1.5 px `ink` border. The border matters: lime against bone is 1.02:1, so without an outline the button would have no visible edge (WCAG 1.4.11). The look is a strip of tape on a box. On `ink` bands the border is dropped.
- The **secondary button** is an ink outline with ink text. Tertiary actions are underlined ink text links.
- **Links** in body copy are ink with an underline. On hover, a lime highlight sits behind the text like a tape strip, and the underline stays so the link is recognisable.
- The **focus ring** is a 2 px `ink` outline with a 2 px offset on light surfaces, and 2 px `lime` on `ink` surfaces.
- Use lime sparingly. It is the brand's single bold note, and a near-black page with one acid accent is a known generic pattern. Keep large `ink` areas to the footer and one CTA band per page. Pages are mostly `bone` and `board`, with lime appearing only where a buyer acts or a selection is confirmed.

Colour is never the only signal. Errors also get an icon and text, and a selected variant also gets a check and a bolder border.

### 5.4 Typography

We use one family, **Archivo** (variable, `wght` 100–900, `wdth` 62–125), loaded with `next/font/google`. It is a grotesque with roots in industrial signage, and its width axis does the work of two typefaces. Expanded black weights match the heavy grotesk of the Hindustan Packaging wordmark, and semi-condensed widths fit dense spec tables on narrow phones.

| Role | Size (mobile → desktop) | Weight / width | Line height |
|---|---|---|---|
| Display (hero) | `clamp(2.25rem, 1.4rem + 4vw, 4.5rem)` | 800 / 120, tracking −0.01em | 1.02 |
| H1 | `clamp(2rem, 1.5rem + 2.2vw, 3.25rem)` | 750 / 112 | 1.08 |
| H2 | `clamp(1.5rem, 1.25rem + 1.2vw, 2.25rem)` | 650 / 106 | 1.15 |
| H3 | `1.25rem` | 600 / 100 | 1.25 |
| Body | `1rem` (16 px) → `1.0625rem` | 400 / 100 | 1.55 |
| Small / caption | `0.875rem` | 400 / 100 | 1.45 |
| Spec table | `0.875rem` → `0.9375rem` | 450 / 87.5, `tabular-nums` | 1.4 |

Rules, from `frontend-design`:

- Body copy is at most 70 characters per line (`max-w-[68ch]`).
- Use sentence case everywhere. No all-caps eyebrow labels, and don't highlight a single word in a headline.
- Dimensions keep the catalogue's format and units (`142 × 130 × 65 mm`). Use a real multiplication sign with thin spaces, and wrap values in `<data>` or a table cell with `tabular-nums`.

### 5.5 Layout, space, shape

- **Grid:** 4 columns under 640 px, 8 columns at 640–1023 px, 12 columns at 1024 px and up. Gutters are 16, 24 and 32 px. Max content width is 1280 px, with the hero allowed to reach 1440 px.
- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections use 48 px vertical padding on mobile and 96 px on desktop.
- **Alignment:** left-aligned throughout. Centring is reserved for the confirmation page.
- **Radius:** the radius follows the element's role, so it is not the same everywhere. The logo's sharp architectural corners set the tone. Buttons and controls get 2 px, cards and images 4 px, and tables, the dieline and the logo get 0.
- **Elevation:** flat, like the logo. Cards sit on `board` against `bone` with a 1 px `rule` border. Only the sticky header, the mobile action bar, drawers and dialogs get a shadow, because they float above content.
- **Icons:** one SVG set (Lucide, 1.5 px stroke) sized 20 or 24 px. No emoji as icons. Decorative icons get `aria-hidden`.
- **Imagery:** use real photography of the plant, machines, stacked dispatch and the actual products. Shoot products from the same three-quarter angle with soft daylight so grids look consistent. Product photos use a light sweep. Landing and category photos use a muted sage backdrop (`public/images/home/`, built by `scripts/prepare-home-photos.mjs`) so kraft and white packaging stands apart from the bone page and white cards. Never use flat illustrations in place of a photo. Never use stock "eco leaves" imagery. Use AVIF/WebP through `next/image` with `sizes` set.

### 5.6 Defaults we considered and rejected

The brand's bone-and-near-black base is close to looks that `frontend-design` lists as common generated defaults: a warm off-white background, and near-black with one acid accent. The client's brief wins, so we keep the palette. The site sets itself apart through the **H/P box mark, the tape-seal accent and the dieline**, and avoids the habits that usually come with those palettes: no serif display, no terracotta, no newspaper hairline layout, and no full dark pages.

| Default | Why rejected |
|---|---|
| Navy `#0F172A` + blue SaaS palette, Plus Jakarta Sans (generator output) | Fits any B2B SaaS and says nothing about paper or boxes |
| High-contrast serif display + terracotta accent on the bone background | That is the generic look the brand palette risks sliding into. Archivo and lime keep it industrial |
| Full near-black pages with lime glow effects | Reads as a gaming or crypto template. Dark is limited to the footer and one band per page |
| Kraft-brown everything with green leaf "eco" motifs | Packaging cliché. Kraft stays a material colour in illustration and photography |
| Identical rounded cards with soft shadows and gradient washes | Hides the specs buyers came for |
| Big stat with tiny label hero ("10,000+ boxes/day") | Generic. Use it only if the client supplies a verified number, and never as the hero |
| `01 / 02 / 03` numbering | Allowed **only** on the real five-step ordering process |

### 5.7 Motion

- There is one orchestrated moment. On first load, the hero dieline's cut and crease lines draw in over about 700 ms. The flat board then folds into the isometric carton from the logo over about 500 ms, and the lime tape strip slides across the top seam. Under `prefers-reduced-motion`, the folded box and the flat dieline render side by side with no animation.
- All other motion responds to the user. Mega menu, drawers and accordions run 150–220 ms with ease-out, and exits are faster than entrances. The dieline redraws as dimensions change, and the enquiry-list badge pulses once when an item is added.
- The feel is Apple and Google: calm, short, ease-out, never bouncy. Use the tokens in `globals.css` (`--ease-out-strong`, `--ease-in-out-strong`, `--ease-drawer`) and never the built-in CSS easings.
- Restrained entrances are allowed, because they help the page feel built rather than dumped:
  - Hero text rises in with a 80 ms stagger (`enter` utility), and the hero photo settles from 1.05 to 1. Never hide or fade the LCP image.
  - Below the fold, sections and grids fade up once, 16 px and about 640 ms, through `<Reveal>` (`src/components/ui/Reveal.tsx`). Grid items stagger 70 ms apart, capped at five.
  - The dashed fold line in the ordering steps draws in across the list, like a crease.
- Interaction: buttons press to 0.97, photos zoom to 1.03 on hover (real pointers only), the header gains a soft shadow after 48 px of scroll, and the mega menu, mobile menu and filter sheet animate in and out (exit faster than entrance).
- Still not allowed: hover lift, card shadows, parallax, looping or decorative motion, and any entrance on content that is already on screen when the page is reached by keyboard or anchor.
- Animate only `transform` and `opacity` (plus `clip-path` for the fold line). Never `transition: all`.
- Under `prefers-reduced-motion` and with JavaScript off, nothing is left hidden and nothing travels.

---

## 6. Responsive strategy (mobile and desktop are both first-class)

The build is mobile-first with Tailwind v4's default breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536. Test at **360, 375, 414, 768, 1024, 1280, 1440 and 1920 px**, in both orientations on phones and tablets.

### 6.1 Global rules

- No horizontal page scroll at any width. Use fluid containers (`w-full max-w-…`) and never fixed pixel widths.
- Tap targets are at least 44 × 44 px with at least 8 px between them. Desktop rows may be more compact, but not touch targets.
- Never rely on hover. Every hover affordance also has a tap or focus equivalent.
- Respect `env(safe-area-inset-*)` on the sticky bottom bar and full-screen drawers.
- Never disable zoom. Inputs use ≥ 16 px text so iOS doesn't zoom on focus.
- Use `dvh` instead of `vh` for full-height mobile surfaces.
- Images reserve space with intrinsic `width`/`height` or `aspect-ratio`.

### 6.2 Component behaviour by breakpoint

| Component | Mobile (< 768) | Tablet (768–1023) | Desktop (≥ 1024) |
|---|---|---|---|
| Header | Monogram logo (mark + `HindPack`), quote-list basket icon with count, menu button. Hides on scroll down and returns on scroll up | Same as mobile | Horizontal lockup, full nav, **Get a quote** button (phone lives on Contact, footer and the mobile menu). Sticky at 64 px |
| Products menu | Full-screen drawer with accordion groups and a search field at the top | Drawer | Mega menu: 3 columns of groups and families, plus one featured tile |
| Primary actions | **Sticky bottom bar**: `Get a quote` (primary), `WhatsApp`, `Call` | Sticky bottom bar | In header and inline. No bottom bar |
| Hero dieline | Headline, then dieline, then L/W/H inputs in one row of three (`inputmode="decimal"`), then CTA | Two columns at 6/6 | Two columns at 5/7 with live callouts |
| Product grid | 2 columns, compact cards | 3 columns | 4 columns, with a filter sidebar on category pages |
| Filters | `Filter` button opens a bottom sheet. Active filters show as removable chips | Bottom sheet | Left sidebar of 260 px, always visible |
| Spec table | Each variant becomes a **stacked card** (label on the left, value on the right). A `Compare as table` toggle switches to a scrollable table with a sticky first column | Scrollable table, sticky first column | Full table with sticky header row and row selection |
| Variant selector | Horizontally scrollable chips with snap points and visible overflow fade | Wrapping chips | Wrapping chips |
| Product gallery | Swipeable carousel with dots and counter, tap to zoom | Same | Thumbnails on the left, main image on the right |
| RFQ form | One column, three steps with a stepper (done = green tick) and a review of the list before sending | One column | Two columns: three step cards at 7/12, sticky "Your quote request" summary at 5/12 with the reassurance ticks and the **Send quote request** button |
| Footer | Accordion link groups, then contact block | Two columns | Four columns |

### 6.3 Mobile performance budget

- LCP image ≤ 120 KB AVIF, loaded with `priority`.
- Total JS on product pages ≤ 120 KB gzipped. Pages are Server Components by default, with client islands only for the dieline, variant selector, filters, enquiry list and form.
- Test on throttled 4G with a mid-range Android device profile. Most food-service buyers will browse that way.

---

## 7. Page templates

The wireframes are schematic. `[■]` means an image and `[ Btn ]` means a button.

### 7.1 Home

Section order follows the Trust & Authority + Conversion pattern: hero, proof, then the two business focus areas, then all products, process, industries and the quote CTA.

The home hero is a product photograph (`HeroImage`, files in `public/images/hero/home-desktop.jpg` and `home-mobile.jpg`): kraft delivery boxes, a lime-taped white box and paper food packaging on a bone background. It uses art direction, with a 4:5 crop under 768 px and a 5:4 centred image above. The interactive dieline lives on `/custom-packaging`, not on the home page.

The two focus areas are **delivery boxes for online sellers** (mailers, shipping cartons, printed boxes, partitions, with the dieline as the entry point) and **food packaging** (the six food subcategories with live product counts). The hero headline names both. Marketplace names (Amazon, Flipkart, Myntra) appear only to say where customers sell, with a no-affiliation note, and no claim is made that boxes are approved by or certified for any marketplace. Marketplace packaging guidelines are collected through the quote form instead.

```
DESKTOP ≥1024                                         MOBILE 375
┌──────────────────────────────────────────────┐      ┌───────────────────┐
│ ◧ HINDUSTAN PACKAGING   Products▾ …  [Quote] │      │ ◧ HindPack 🧾2 ☰  │
├──────────────────────────────────────────────┤      ├───────────────────┤
│ Corrugated boxes and      ┌────────────────┐ │      │ Corrugated boxes  │
│ paper packaging,          │  ┌──┬────┬──┬──┐│ │      │ and paper         │
│ made to your size.        │  │  │    │  │  ││ │      │ packaging, made   │
│                           │  ├──┼────┼──┼──┤│ │      │ to your size.     │
│ 3, 5 & 7-ply · food-grade │  │  │ L  │W │  ││ │      │ ┌───────────────┐ │
│ paper · custom print      │  └──┴────┴──┴──┘│ │      │ │   dieline     │ │
│                           │ L[300] W[200] H[150] mm│ │ └───────────────┘ │
│ [Get a quote for this size]  Browse products │      │ L[ ] W[ ] H[ ] mm │
│                           └────────────────┘ │      │ [Get a quote ...] │
├──────────────────────────────────────────────┤      ├───────────────────┤
│ Proof strip: plant photo · capacity · certs · │      │ Proof (2×2 grid)  │
│ client logos (static, no auto-carousel)       │      ├───────────────────┤
├──────────────────────────────────────────────┤      │ Product groups    │
│ Product groups: 4 × 2 image tiles             │      │ 2-col tiles       │
├──────────────────────────────────────────────┤      ├───────────────────┤
│ How ordering works: 1 Enquiry → 2 Sample →    │      │ Steps (vertical)  │
│ 3 Approval → 4 Production → 5 Dispatch        │      ├───────────────────┤
├──────────────────────────────────────────────┤      │ Industries list   │
│ Industries (6 links with photo)               │      ├───────────────────┤
├──────────────────────────────────────────────┤      │ Quote CTA band    │
│ Quote CTA band + reply-time promise           │      ├───────────────────┤
│ Footer                                        │      │ Footer accordions │
└──────────────────────────────────────────────┘      ├───────────────────┤
                                                      │[Get a quote][WA][☎]│ ← sticky
                                                      └───────────────────┘
```

`◧` stands for the H/P box mark. On desktop the header shows the horizontal lockup, and on mobile the monogram (§5.2). The middle dots in the hero sub-line are placeholder layout only. Final copy should be a plain sentence.

### 7.2 Product family page (e.g. Paper cups)

```
DESKTOP                                               MOBILE
┌ Breadcrumb: Products / Cups & drinkware / Paper cups ┐  ┌ ‹ Cups & drinkware ┐
│ [■ gallery  ][ Paper cups                        ]  │  │ [■ swipe gallery ] │
│ [■][■][■    ][ Single, double & ripple wall.     ]  │  │ Paper cups         │
│             [ Wall: (Single)(Double)(Ripple)    ]  │  │ Wall: ‹chips›      │
│             [ Size: (4 oz)(8 oz)(12 oz)…        ]  │  │ Size: ‹chips›      │
│             [ Colour: white / kraft · Print: yes ]  │  │ Key specs card     │
│             [ Qty [  5,000 ] [Add to enquiry]   ]  │  │ Qty [ ] [Add]      │
├──────────────────────────────────────────────────┤  ├────────────────────┤
│ Specifications (table, sticky header, tabular)    │  │ Spec cards per     │
│ Size │Capacity│Dimensions (mm)│GSM │Coating│Packing│  │ variant + "Compare │
├──────────────────────────────────────────────────┤  │ as table" toggle   │
│ MOQ · lead time · print options · sample request  │  ├────────────────────┤
│ Related: lids, sleeves, carriers                  │  │ MOQ/lead accordion │
└──────────────────────────────────────────────────┘  │ Related (scroll)   │
                                                      │[Add to enquiry][WA]│ ← sticky
                                                      └────────────────────┘
```

- The selected variant updates the URL (`?wall=double&size=12oz`), highlights its spec row, and pre-fills the enquiry.
- When the catalogue has two different spec sets for the same nominal size, both rows are shown and labelled. They are never merged.

### 7.3 Custom packaging / size-to-quote

The dieline gets the full width. Next to it, buyers set box style (RSC, die-cut mailer, tray), ply (3/5/7), flute (to be confirmed), print (none, 1–4 colour flexo, offset), and an artwork or dieline upload. Below sit guides on how to measure internal dimensions, how ply and flute affect strength, and the factors that drive MOQ and cost. On mobile the dieline collapses to a 16:9 preview and the options become a stepped form.

### 7.4 Quote (RFQ)

The form is progressive and has three steps on mobile:

1. **What you need.** Enquiry-list items with editable quantities, or a product picker. For custom boxes: style, internal L × W × H with a unit toggle (mm / cm / in), ply, print, and an optional artwork upload (PDF/AI/PNG, ≤ 20 MB).
2. **Delivery.** City/PIN, required-by date, and whether this is a repeat or one-off order.
3. **You.** Name, company, work email, phone (with a "Also WhatsApp me" checkbox), GSTIN (optional), and a message.

Form rules, from the skills and RFQ research:

- Visible labels above fields, never placeholder-only labels. Use the correct `type`, `inputmode` and `autocomplete` (`organization`, `email`, `tel`, `postal-code`).
- Validate on blur. Errors appear next to the field in `cut` with an icon, and an error summary is announced with `aria-live` on submit.
- Before the form, state MOQ, typical lead time, and **"We reply within N working hours"** with the person or team who replies.
- The quote page follows the cart-and-checkout pattern buyers already know from Amazon, Flipkart and Zepto: a coloured header band with three reassurance ticks, white step cards on bone with numbered badges that turn green when complete, a basket-style list with one-tap quantity chips (500, 1,000, 2,500, 5,000, 10,000), and a sticky summary that holds the send button. Optional fields (company, GSTIN, message) sit behind one "Add company, GSTIN or a note" disclosure. `ok` green is used only for completed steps and reassurance ticks.
- The submit label says what happens: **"Send quote request"**. The confirmation page shows a reference number, a summary, the reply-time promise and a WhatsApp link. It never just says "Submitted successfully".
- Drafts persist in `localStorage` so a mobile buyer can leave and return.

### 7.5 About / plant

Lead with real photographs of corrugators, printers, die-cutters and dispatch. Show capacity and certifications only when the client supplies them. Add a short timeline, where sequence numbering is legitimate, and a map with the plant address.

---

## 8. Component inventory

Build each component once, as a Server Component unless it needs interactivity, which is marked (client).

`SiteHeader`, `MegaMenu` (client), `MobileNavDrawer` (client), `MobileActionBar` (client), `Breadcrumbs`, `DielineHero` (client, SVG), `ProofStrip`, `ProductGroupTile`, `ProductCard`, `VariantSelector` (client), `SpecTable` / `SpecCards`, `FilterPanel` / `FilterSheet` (client), `EnquiryList` (client, context + `localStorage`), `QuoteForm` (client + Server Action), `ProcessSteps`, `IndustryLink`, `CtaBand`, `SiteFooter`, `Accordion` (client), `Button`, `Field`, `Chip`, `Badge`.

States to design for each interactive component: default, hover (desktop), focus-visible, active/pressed, selected, disabled, loading, error and empty. Empty states give direction, for example "No sizes match these filters. Clear filters or ask for a custom size."

---

## 9. Copy guidelines

- Write from the buyer's side. Name things by what the buyer orders ("Paper cups"), not by internal codes ("NR-PC").
- Use sentence case, plain verbs and active voice. A button keeps the same name through the whole flow ("Add to enquiry" → "Added to enquiry").
- Make claims only when they can be proved. Don't use "eco-friendly", "food-safe" or "biodegradable" unless the specific product's certification supports it. Show certifications by name.
- Show specs verbatim from the catalogue. Write "Not specified" when a value is missing, and never fill one in by guessing.
- Show packing quantities as **packing**, not MOQ, unless the client confirms they are MOQs.

---

## 10. Accessibility floor (WCAG 2.2 AA)

Every UI pull request is audited with the `web-design-guidelines` skill. The non-negotiables are:

- Semantic landmarks, a skip link, one `h1` per page and headings in order.
- `<button>` for actions and `<Link>` for navigation. No clickable `div`s.
- A visible `:focus-visible` ring: 2 px `ink` with a 2 px offset on light surfaces, and 2 px `lime` on `ink` surfaces. Never use a lime ring on bone or white. Sticky header and bottom bar use `scroll-padding` so they never hide the focused element.
- Icon-only buttons (menu, enquiry list, WhatsApp, call) get `aria-label`.
- Spec tables use `<table>`, `<th scope>` and a `<caption>`. Stacked mobile cards use `<dl>`.
- The dieline SVG has `role="img"` and an `aria-label` that states the current dimensions. Inputs drive it, so it is never the only way to enter data.
- Mega menu and drawers trap focus, close on `Esc`, and return focus to their trigger.
- Respect `prefers-reduced-motion`. Text must stay readable at 200% zoom and 320 px width.

---

## 11. SEO and metadata

- Use the Metadata API: per-page `generateMetadata`, canonical URLs, and Open Graph images per product family.
- Add JSON-LD: `Organization` and `LocalBusiness` on Home, About and Contact; `Product` with `additionalProperty` for specs on family pages; `BreadcrumbList` everywhere.
- `sitemap.ts` and `robots.ts`. Spec tables are server-rendered HTML so they can be indexed.
- Titles follow `"{Family} — sizes & specs | Hindustan Packaging"` and `"{N}-ply corrugated boxes manufacturer in {City} | Hindustan Packaging"`.
- OG images (`opengraph-image.tsx`) use the horizontal lockup on `bone`, with the product photo and a lime tape strip behind the title.
- `Organization` JSON-LD sets `name: "Hindustan Packaging"`, `alternateName: "HindPack"`, and `logo` pointing to `/brand/hp-mark.svg` (plus a 512 px PNG export).

---

## 12. Implementation notes (Next.js 16 in this repo)

Re-check `node_modules/next/dist/docs/` before coding, as `AGENTS.md` requires. Points that affect this design:

- Use the App Router under `app/`. The repo currently has no `app/` source (only a stale `.next/` build), so scaffold `app/layout.tsx`, `app/page.tsx` and `app/globals.css` first.
- `params` and `searchParams` are **async** in Next 16 (`const { family } = await params`).
- Use `proxy.ts`, not `middleware.ts`, if request-level logic is ever needed.
- `next/image`: the default `qualities` is now `[75]`, local images with query strings need `images.localPatterns`, and the default `minimumCacheTTL` is 4 hours.
- The RFQ form submits through a **Server Action**. Validate on the server, rate-limit, verify the upload type and size, and never trust client totals.
- Fonts:

```ts
// app/layout.tsx
import { Archivo } from 'next/font/google'
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' })
```

- Tokens go in Tailwind v4 `@theme`:

```css
/* app/globals.css */
@import "tailwindcss";

@theme {
  --font-sans: var(--font-archivo), ui-sans-serif, system-ui, sans-serif;

  --color-bone: #F4F1EA;
  --color-ink: #0E0E0E;
  --color-lime: #D6FF3D;
  --color-lime-deep: #B8E01F;
  --color-board: #FFFFFF;
  --color-slate: #55524B;
  --color-kraft: #B5875A;
  --color-kraft-deep: #7A5232;
  --color-flute: #E6DCCB;
  --color-cut: #C8102E;
  --color-rule: #DAD5CA;
  --color-control: #7D7A72;

  --radius-control: 2px;
  --radius-card: 4px;
}
```

- **Data model.** Use `data/catalogue.ts` (typed), generated once from the `.docx` and reviewed by hand.

```ts
type Source = 'NR' | 'Vanta' | 'Pappco' | 'Web' | 'Client'
type Variant = {
  id: string; label: string; source: Source
  capacity?: string; dimensions?: string; gsm?: string
  coating?: string; packing?: string; colours?: string[]; customPrint?: boolean
}
type Family = { slug: string; group: string; name: string; summary: string; variants: Variant[]; notes?: string }
```

  Source tags are kept for internal traceability and are **not displayed** publicly.

---

## 13. Using the vendored skills while building

1. **Before designing a page**, read `.cursor/skills/frontend-design/SKILL.md` and this document. Keep the dieline as the only bold element.
2. **For targeted UX questions**, query the local database:

   ```bash
   python3 .cursor/skills/ui-ux-pro-max/scripts/search.py "mobile filter bottom sheet" --domain ux
   python3 .cursor/skills/ui-ux-pro-max/scripts/search.py "image optimization streaming" --stack nextjs
   ```

3. **Before merging any UI change**, run the `web-design-guidelines` review on the changed files, then go through the `ui-ux-pro-max` pre-delivery checklist at 375, 768, 1024 and 1440 px.

---

## 14. Delivery phases

| Phase | Scope |
|---|---|
| 0. Brand | Pick a logo concept, rebuild it as an isometric-grid SVG, export all lockups and colour versions (§5.2), favicon and app icon |
| 1. Foundation | Scaffold `app/`, tokens, Archivo, header/footer with logo lockups, mobile action bar, `Button`/`Field`/`Chip`, catalogue data file |
| 2. Catalogue | `/products`, group and family pages, spec table and cards, variant selector, filters |
| 3. Conversion | Enquiry list, `/quote` multi-step form + Server Action + email/CRM hand-off, thanks page |
| 4. Signature | `DielineHero` and `/custom-packaging` |
| 5. Trust & SEO | About/plant, industries, resources, JSON-LD, sitemap, OG images |
| 6. QA | Accessibility audit, device matrix, Core Web Vitals on throttled mobile, copy review with client |

---

## 15. Open questions for the client

1. Brand: the name is confirmed as Hindustan Packaging (HindPack), and the colours are bone, near-black and acid-lime. Still to decide: which of the three logo concepts goes forward, who redraws it as vector, and the legal entity name and domain for the footer and JSON-LD.
2. What is the corrugated range: ply options, flute types (B, C, E, BC…), max/min sheet size, print methods, and the MOQ for each?
3. What are the plant location(s), monthly capacity and certifications (FSC, ISO, FSSAI food-contact…)?
4. Which reply time can sales reliably promise, and who receives RFQs (email, CRM, WhatsApp Business)?
5. Should prices or price ranges be shown for standard food-service items, or is everything quote-only?
6. Which languages are needed? English first, but should Hindi or Gujarati follow?
7. Can a plant and product photo shoot be arranged? It is the biggest single quality lever for this design.

---

## Appendix A. Logo concept prompts (Nano Banana)

These prompts generate **concept references** for §5.2. Pick one direction, then redraw it as vector before production. Every prompt asks for strictly flat colour in `#F4F1EA`, `#0E0E0E` and `#D6FF3D`.

### A.1 Primary stacked lockup (`HINDUSTAN` / `PACKAGING`)

```text
Flat 2D vector logo design on a solid warm paper-bone (#F4F1EA) background with generous empty margin space. Centered at the top, a bold geometric isometric shipping box icon in near-black (#0E0E0E) showing two clean front-facing side panels and a crisp electric acid-lime (#D6FF3D) top tape seal across the center seam. Embedded cleanly in negative space (#F4F1EA) or sharp geometric cutouts: a heavy, blocky geometric letter "H" centered on the left face of the box, and a matching heavy geometric letter "P" centered on the right face of the box, both aligned to the box's isometric angles. Directly below the box icon, a stacked wordmark reading "HINDUSTAN" on the top line and "PACKAGING" underneath, flush-aligned in a single ultra-bold geometric grotesk sans-serif typeface in near-black (#0E0E0E) with tight letter-spacing and uniform stroke weight. Bold, futuristic consumer-industrial aesthetic inspired by PRIME, DAVID, Liquid Death, and Aesop. Strictly flat 2D vector graphics: solid flat colors only (#F4F1EA, #0E0E0E, #D6FF3D), no gradients, no 3D shading or bevels, no drop shadows, no swooshes, and no cartoon mascots.
```

### A.2 Horizontal lockup (`HINDUSTAN PACKAGING`)

```text
Flat 2D vector horizontal logo lockup centered on a solid warm paper-bone (#F4F1EA) background with wide clear-space. On the left, a strong geometric isometric corrugated box emblem in near-black (#0E0E0E) with sharp architectural corners and a crisp electric acid-lime (#D6FF3D) packaging tape strip sealing the top flap. On the two visible side faces of the box: a bold, angular geometric "H" on the left face and a matching bold geometric "P" on the right face, cleanly cut out in warm paper-bone (#F4F1EA) with razor-sharp edges. To the right of the box on a single horizontal line, the wordmark "HINDUSTAN PACKAGING" in a single heavy, ultra-bold grotesque sans-serif font in near-black (#0E0E0E), tight tracking, perfectly level baseline, one uniform bold weight only. Confident, futuristic, global-ready industrial look in the spirit of Aesop, PRIME, and Liquid Death. Pure flat 2D vector art: no gradients, no bevels, no shadows, no curved swooshes, and no cartoon duck.
```

### A.3 Monogram / box-stamp mark (`HindPack`)

```text
Flat 2D vector emblem and monogram logo centered on a solid warm paper-bone (#F4F1EA) background with generous clear-space, built for corrugated cartons, shipping tape, and app icons. A bold, crisp isometric shipping box mark with heavy near-black (#0E0E0E) outlines and faces, featuring a bold geometric letter "H" on the left side face, a matching bold geometric letter "P" on the right side face, and a sharp electric acid-lime (#D6FF3D) center tape strip sealing the top of the box. Locked tightly directly beneath the box, the heavy condensed geometric sans-serif monogram "HindPack" in near-black (#0E0E0E) with ultra-tight letter-spacing and a single uniform black weight. High-contrast, utilitarian, futuristic minimalism in the spirit of DAVID and PRIME—distinctive and structured without being sparse. Strictly flat 2D vector graphic: solid flat colors only (#F4F1EA, #0E0E0E, #D6FF3D), no gradients, no bevels, no drop shadows, no swooshes, and no cartoon mascots.
```

When reviewing generated concepts, check four things. The H and P must follow the face angles, not sit flat on them. The isometric angles must match on both faces. The tape must sit on the ink box, never directly on bone. The mark must still read at 24 px.
