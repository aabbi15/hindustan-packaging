# Agent guide: write a blog post and open a PR

For any AI agent (Cursor, Claude Code, Codex and others) asked to "write a blog post" or "post today's blog". You write one post and open one pull request. A human reads it and clicks Merge. **Never merge it yourself.**

Repo: `https://github.com/aabbi15/hindustan-packaging` (default branch `main`). Background on how the blog works: `docs/BLOG.md`.

## Rules that always apply

- One post per PR. A PR changes only `content/blog/<slug>.md`, plus optionally one line in `src/components/home/industries.ts` (see step 6). Nothing else.
- Do not edit existing posts unless the prompt asks you to.
- Do not push to `main`. Do not merge. Do not force-push. Do not touch `.env*`, `package.json` or lockfiles.
- Never invent facts. See "Facts" below.
- The `date` in the file is the day the post goes live. Merging early does not publish early.

## Steps

### 1. Set up

```bash
git checkout main && git pull
npm ci
git checkout -b blog/<slug>        # slug = the file name without .md
```

### 2. Choose the topic

If the prompt gives a topic, use it. If it says only "write today's post":

1. List what exists: `ls content/blog` and read the titles.
2. Open the topic plan in `docs/BLOG.md` and pick an item not yet written, in the cluster with the fewest posts.
3. One buyer question per post. Do not repeat or overlap an existing post. If it is close to one, link to that post instead.

### 3. Create the file

```bash
npm run new-post -- "Post title" --category <category>
```

Categories: `custom-boxes`, `ecommerce-packaging`, `food-packaging`, `buying-guides`.
This picks the next free day as the go-live date. Only pass `--date` if the prompt gives a date.
Slug: lowercase words joined by hyphens, under 75 characters, no dates in it.

### 4. Write it

Fill every `TODO` in the top section and write the body. Format and rules are in `docs/ADD-A-BLOG-POST.md`. In short:

- `title` under about 60 characters, in plain buyer language.
- `description` 120-160 characters.
- `summary` 40-60 words: the direct answer, readable on its own.
- 2 to 4 `faq` entries that buyers really ask, each answered in one to three sentences.
- Body: 450+ words, `##` sections only (never `#`), a table or numbered list, no filler.
- Do not repeat the summary as the first line of the body.
- At least 3 internal links: one other post (`/blog/<slug>`), one product or category, and `/quote`.
- Use British or Indian English as the existing posts do (for example "colour", "litre"). Plain, practical tone, no hype.

**Links must exist.** Products are `/product/<slug>` and slugs are in `src/generated/catalogue.json` (`products[].slug`). Categories are `/products/<category>` and `/products/<category>/<subcategory>`. Never link to a page you did not check. `blog:check` will catch broken ones.

### 5. Facts

This is a packaging business and readers act on what we say.

- State only things that are standard industry knowledge, or that are in this repo (catalogue, `docs/`, existing posts).
- Never invent prices, lead times, minimum order quantities, certifications, standards or regulations. If a number matters and you are not certain, leave it out or say "ask us".
- Do not claim food-safe, certified, compostable or similar unless the catalogue says so for that product.
- Do not copy text from other websites.
- List anything you are less than sure of in the PR body under "Please verify".

### 6. Optional: show it on an industry page

If the post clearly belongs to an industry on `/industries`, add its slug to that industry's `posts` list in `src/components/home/industries.ts` (first live post wins). Skip this if unsure.

### 7. Check

```bash
npm run blog:check          # must show 0 errors; fix warnings that make sense
npm run lint
```

If a check fails, fix the post and run it again. Do not open the PR with errors.

### 8. Commit, push, open the PR

```bash
git add content/blog/<slug>.md          # plus industries.ts only if you edited it
git commit -m "Add blog post: <title>"
git push -u origin blog/<slug>
gh pr create --base main --head blog/<slug> \
  --title "Blog: <title> (goes live <YYYY-MM-DD>)" \
  --body-file /tmp/pr-body.md
```

PR body (write it to `/tmp/pr-body.md` first):

```md
## New post
**<title>**
Category: <category> · Goes live: <YYYY-MM-DD> (India time) · Words: <n>

## What it covers
<two sentences>

## Please verify
- <each claim, size or number you were not fully sure of, or "Nothing flagged">

## Links added
- <internal links and the industry page, if any>

Merge any time. The post stays hidden until its date.
```

**No write access?** The repo is public, so you can work from a fork: `gh repo fork --clone=false`, push the branch to your fork, then `gh pr create --repo aabbi15/hindustan-packaging --head <your-user>:blog/<slug> ...`.

### 9. Report back

Reply with the PR link, the title, the go-live date and the "Please verify" list. Then stop. Do not merge.

## If a check fails in the PR

The GitHub check `Blog check` runs `npm run blog:check` and confirms the PR only changes blog files. If it fails, read the log, push a fix to the same branch, and do not open a second PR.

## For the repo owner

One-time setup so you only ever click Merge:

1. **Repo settings, Branches:** protect `main`, require the `Blog check` status to pass and require a pull request before merging. This stops anyone, human or agent, from pushing straight to `main`.
2. **Settings, Actions, General:** under "Fork pull request workflows", require approval for outside contributors. Public repos receive PRs from strangers, and approval stops their code running in your checks.
3. **Vercel:** a preview deploy is built for each PR. Open it to see the post before merging. `/blog/<slug>` shows the post only if its date is today or earlier, so to preview a future-dated post, ask the agent to set today's date temporarily, or trust the check and read the file diff.
4. **Merge** with "Squash and merge". Vercel deploys `main`, and the post appears on its date.
