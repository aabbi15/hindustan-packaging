# Blog: how to publish daily

Short checklist: `docs/ADD-A-BLOG-POST.md`. This file is the full reference.

The blog is a folder of Markdown files. There is no database and no admin panel to maintain. One file is one post. Posts go live on the date written in the file, so you can write a week ahead and let the site publish them one a day.

## Publish a post in five steps

1. `npm run new-post -- "Your post title" --category food-packaging`
   Creates `content/blog/your-post-title.md`, dated the day after your latest post (add `--date 2026-12-05` to choose a day).
   Categories: `custom-boxes`, `ecommerce-packaging`, `food-packaging`, `buying-guides`.
2. Fill in every `TODO` (description, summary, FAQ, related links) and write the article under the frontmatter.
3. `npm run blog:check` lints the post (see below). Fix every error and as many warnings as make sense.
4. Commit and push. Vercel deploys.
5. On the date in the file the post appears on `/blog`, its category page, the RSS feed and `sitemap.xml`. No second deploy is needed.

You can also create and edit files in the GitHub web editor (`content/blog/...`). A commit there triggers the deploy.

### How scheduling works

- A post is visible when its `date` is today (India time) or earlier. Future-dated posts return 404 and are left out of the sitemap and feed.
- The blog pages regenerate hourly (`revalidate = 3600`), so a post dated today appears within an hour of midnight IST.
- To pull a post, delete the file or set a future date.

## Post format

```md
---
title: "Under 60 characters if you can"
description: "120-160 characters. What the reader will learn. This is the Google snippet."
date: 2026-12-01
category: buying-guides
summary: "The direct answer in 40-60 words. Shown in a box at the top of the post."
faq:
  - q: "A question a buyer really asks"
    a: "A direct answer in one to three sentences."
related:
  - label: "Corrugated shipping boxes"
    href: "/products/shipping-corrugated-boxes"
---

Body in Markdown. Use ## for sections (they become the contents list). Never use # (the title is the H1).
```

`updated: 2026-12-10` (optional) shows a "Updated" date and sets `dateModified`. Use it when you materially refresh an old post.

## SEO rules built in (from the `seo`, `content-strategy`, `ai-seo`, `schema` skills)

What the code already does for you:

- Clean permanent URLs: `/blog/<slug>`; categories are topic hubs at `/blog/category/<category>`; real paginated URLs (`/blog/page/2`).
- Unique title, description, canonical URL and share image per post (`opengraph-image.tsx` renders one automatically).
- `BlogPosting` and `BreadcrumbList` structured data with author, publisher, `datePublished` and `dateModified`.
- A visible short-answer box and FAQ section. These are the parts search engines and AI assistants quote. We do not add `FAQPage` markup, because Google no longer shows it for most sites.
- Sitemap entries, RSS feed, and links between posts, categories, products and the quote form.

What you must do per post (the checker flags most of these):

- One search intent per post. Write for a real buyer question ("pizza box size for 10 inch pizza"), not a keyword list.
- Lead with the answer, then explain. Put numbers, tables and numbered steps in the body. They get quoted.
- Link to at least 3 pages, including 1 other post and 1 product or category page, and end with a link to `/quote`.
- Only state facts you can stand behind: sizes, plies, MOQs, lead times. Do not copy competitors' text.
- Aim for 450+ words. Add real photos to `public/` only if you own them; the cover art is generated from the category.

## Linking a post to an industry

Each industry on `/industries` shows one guide. Add the post slug to that industry's `posts` list in `src/components/home/industries.ts` (first live post wins). Industry guides already written: glass, ceramics, heavy parts, inserts for electronics and devices.

## Topic plan: one post a day

Build clusters, not random posts. Each cluster has one main guide plus supporting posts that link to it and back.

| Cluster | Main guide (done) | Supporting ideas |
| --- | --- | --- |
| Box sizing and strength | 3-ply, 5-ply or 7-ply | Box size for common products (shoes, books, mobiles), edge crush test explained, how much weight a box holds, flute types (B, C, E), how to stack boxes |
| E-commerce shipping | Courier boxes for online sellers | Packing glass and fragile items, mailer vs corrugated box, returns packaging, bubble wrap vs paper fill, packaging for Amazon FBA and Flipkart |
| Food packaging | Pizza box sizes, paper cups | Burger and sandwich boxes, bakery and cake boxes, grease-proof paper, takeaway bags, compostable vs plastic, paper cup sizes in ml |
| Buying guides | RSC, HSC and FOL, packaging brief | MOQ explained, how printing works (flexo vs offset), how long production takes, sample before bulk order, how to compare quotes, GST and invoicing for packaging |

Rhythm that works: Monday-Friday one post, plus a Saturday refresh of an older post (update `updated`, add one new section). After 90 days, check Google Search Console and write more of what already gets impressions.

## Not set up yet (do these once the site is live)

- Set `NEXT_PUBLIC_SITE_URL` to the real domain in Vercel. Canonicals, the sitemap, RSS and share images use it.
- Add the site in Google Search Console, submit `/sitemap.xml`, and use "Request indexing" on the first posts.
- Real author byline: posts show "Hindustan Packaging team". Add a named author later if you want stronger trust signals.

## If you outgrow files

The posts are read in one place, `src/lib/blog/index.ts` (`getAllPosts`, `getPost`). A headless CMS (Sanity, Contentful, Payload) can replace that file without touching any page. Only do this if non-technical people need to publish without GitHub.
