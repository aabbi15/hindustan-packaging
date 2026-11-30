# Add a blog post (the short version)

A post is one Markdown file in `content/blog/`. There is no database or admin panel. A post goes live on the date written in the file, so you can write several ahead and they publish one per day.

## The workflow

1. **Create the file**
   ```bash
   npm run new-post -- "How to pack glass bottles" --category custom-boxes
   ```
   This makes `content/blog/how-to-pack-glass-bottles.md`, dated the day after your latest post.
   Add `--date 2026-12-10` to choose the day.
   Categories: `custom-boxes`, `ecommerce-packaging`, `food-packaging`, `buying-guides`.

2. **Fill it in.** Replace every `TODO` in the top section (title, description, summary, FAQ, related links), then write the article underneath.

3. **Check it**
   ```bash
   npm run blog:check
   ```
   Fix every `ERROR` (missing fields, broken links, leftover `TODO`). `warn` lines are advice on length and structure. Fix the ones that make sense.

4. **Preview it** with `npm run dev` and open `/blog/<file-name>`. Future-dated posts show a 404 until their day. To preview one, temporarily set its `date` to today.

5. **Publish.** Commit and push to the branch Vercel deploys. You can also create or edit the file in the GitHub web editor, which does the same thing.

6. **It goes live by itself** on the date in the file, within about an hour after midnight India time. It then appears on `/blog`, its category page, the RSS feed and `sitemap.xml`. No second deploy is needed.

## What goes in the top section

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
```

Optional: `updated: 2026-12-10` shows an "Updated" date. Use it when you refresh an old post.

## Writing rules

- One buyer question per post. Lead with the answer, then explain.
- Use `##` for sections, never `#`. The title is already the main heading.
- Use a table for comparisons and a numbered list for steps.
- Link to at least 3 pages: one other post, one product or category, and the quote form (`/quote`).
- Do not state facts you cannot back up (sizes, plies, lead times, regulations).
- Aim for 450+ words.

## Related tasks

| I want to | Do this |
|---|---|
| Show a post on an industry page | Add the file name (no `.md`) to that industry's `posts` list in `src/components/home/industries.ts`. The first live post is shown. |
| Take a post down | Delete the file, or set a future `date`. |
| Pick topics | See the topic plan in `docs/BLOG.md`. |
| Set the real domain | Set `NEXT_PUBLIC_SITE_URL` in Vercel, so canonicals, sitemap and share images are correct. |

Full reference (SEO rules, topic plan, how to move to a CMS): `docs/BLOG.md`.
