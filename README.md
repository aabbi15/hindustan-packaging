# Hindustan Packaging website

B2B catalogue and quote site for corrugated boxes and paper packaging. Next.js 16 (App Router), React 19, Tailwind v4.

## Run

```bash
npm install
cp .env.example .env.local   # fill in contact details, Supabase and SMTP
npm run dev                  # http://localhost:3000
```

Contact details and the reply-time promise are read from `.env.local`. Anything left blank is hidden on the site.

Quote requests are saved to Supabase (table `quote_requests`, artwork in the private `quote-artwork` bucket; run `supabase/quote_requests.sql` once in the SQL Editor) and emailed over SMTP to the addresses in `QUOTE_NOTIFY_TO`. A visitor sees success if at least one of the two worked. With neither configured, requests are logged to the server console in development and rejected in production.

## Catalogue data

The editable source is the set of CSV files in `data/catalogue/` (format in `Product_Catalogue_Data_Schema_and_CSV_Guidelines.md`). After editing them:

```bash
npm run catalogue
```

This re-extracts the CSVs from the source catalogue, validates them, and writes `src/generated/catalogue.json`. Review queues and dedup notes are in `data/catalogue/reports/`.

Note: `scripts/extract-catalogue.mjs` regenerates the CSVs from `data/source/catalogue.html`, an HTML export of `Unified_Deduplicated_Packaging_Product_Catalogue.docx` made with `textutil -convert html`. If you hand-edit the CSVs, run only `node scripts/build-catalogue.mjs` so your edits aren't overwritten.

## Design

- `docs/DESIGN.md`: brand, tokens, responsive rules and page templates.
- `.cursor/skills/`: design skills used to build and review the UI. See `SOURCES.md` there.
- `node scripts/screenshot.mjs <url> <out.png> [width] [height] [--full]`: viewport screenshots at true phone widths.
