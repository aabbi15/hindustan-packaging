<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Design

Before building or changing UI, read `docs/DESIGN.md` (Hindustan Packaging brand, tokens, responsive rules) and use the design skills in `.cursor/skills/`: `frontend-design` for direction, `ui-ux-pro-max` for UX lookups, and `web-design-guidelines` to audit before merging.

# Blog posts

When asked to write, add or schedule a blog post, follow `docs/AGENT-BLOG-PR.md`: branch `blog/<slug>`, one post per PR, run `npm run blog:check`, open a PR with `gh pr create`, and never merge it. The owner merges.
