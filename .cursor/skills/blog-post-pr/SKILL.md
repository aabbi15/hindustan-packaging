---
name: blog-post-pr
description: Write a new Hindustan Packaging blog post and open a GitHub pull request for it, for the owner to merge. Use when asked to write, add, publish or schedule a blog post or "today's blog".
---

# Blog post PR

Follow `docs/AGENT-BLOG-PR.md` exactly. Summary:

1. Branch `blog/<slug>` from an up-to-date `main`.
2. Pick a topic not already in `content/blog/` (topic plan: `docs/BLOG.md`).
3. `npm run new-post -- "Title" --category <category>`, then fill every `TODO` and write the article (format: `docs/ADD-A-BLOG-POST.md`).
4. No invented facts, prices, lead times or certifications. Link only to pages that exist.
5. `npm run blog:check` (0 errors) and `npm run lint`.
6. Commit only the post file, push, `gh pr create`, report the PR link and any "Please verify" items.

Never merge, never push to `main`, one post per PR.
