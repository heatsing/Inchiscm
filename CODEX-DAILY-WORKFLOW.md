# Codex Daily Workflow

## Daily inputs

When available, review:

- GSC clicks, impressions, CTR, and average position
- top queries and top pages
- high-impression, low-CTR queries
- queries and pages ranking in positions 8–20
- GA users, sessions, landing pages, engagement time, and events

Do not invent missing data. State clearly when decisions use general quality practices rather than current analytics.

## Early-launch guardrail

When the available GSC sample has fewer than 100 impressions, treat CTR and average position as directional rather than decision-grade data. Do not respond with broad title rewrites, page expansion, or mass indexing requests. Focus on crawlability, canonical and sitemap accuracy, page usefulness, internal links, and converter UX. A Google `site:` result count is only an estimate; use the GSC Page indexing report filtered by the submitted sitemap for index coverage decisions.

When impressions rise sharply but CTR remains very low, prioritize title and meta clarity, stronger visible direct answers, useful internal links, and page-quality improvements. Do not respond by adding many new pages, changing URLs, or over-optimizing based on one day of data.

When GSC top pages show one cluster receiving most impressions, optimize that cluster first instead of making sitewide changes. Improve the cluster by adding content depth, diversifying internal links, strengthening the related hub page, and avoiding new page creation unless query data proves a clear gap. On 2026-07-20, height pages were the first clearly tested cluster, so the priority was CTR and intent match for dynamic height conversion pages.

When impressions collapse after a new-site test, do not add pages first. Prioritize cluster-level CTR improvement, hub page strengthening, internal link diversity, template differentiation, and technical link and canonical checks.

After P0 recovery fixes are complete, use the P1 recovery step before adding pages: improve internal link diversity, section related links by intent, differentiate dynamic templates with factual range-based context, and confirm all rendered internal links resolve to generated sitemap routes.

When impressions fall but average position improves, do not panic. Treat it as ongoing Google testing and continue conservative quality improvements, internal link refinement, crawl safety checks, and data logging while waiting for clearer top-query and top-page data before adding pages.

If impressions keep falling but average position improves, avoid daily major edits. Wait 48 hours after the last substantial SEO or template change before making another large change, unless a clear technical bug is found.

## Permanent no-deletion rule

Existing URLs must remain live, indexable, self-canonical, present in the sitemap, and internally accessible. Do not delete routes, return 404 or 410, add noindex, redirect existing pages, remove them from the sitemap, canonicalize them to another page, reduce route count, or replace existing URLs with a generic hub. When a page is weak, improve its usefulness and differentiation first.

No indexable route may be published unless its final static HTML contains a unique title, useful description, self-referencing canonical, visible H1 and answer, valid matching JSON-LD, and sitemap entry.

## Daily analysis

1. Find relevant queries with impressions but no matching page.
2. Find pages or queries with low CTR.
3. Find pages ranking in positions 8–20.
4. Find landing pages with weak engagement or converter usage.
5. Find pages that need stronger contextual internal links.
6. Identify topics that should not be expanded because demand is weak, intent is unrelated, or the result would be thin.

For product-dimension tasks, check whether queries mention dimensions, `L x W x H`, length and width, boxes, packages, furniture, luggage, product specs, or fit checks. Route these queries to `/inches-to-cm-dimensions`, `/cm-to-inches-dimensions`, or `/common-product-dimensions-in-cm` when possible. Improve those existing pages before creating any new dimension URLs.

## Daily execution options

Choose the smallest evidence-backed action:

- update meta titles
- update meta descriptions
- improve visible direct answers
- add relevant internal links
- add at most one high-intent page
- write at most one high-quality guide or blog page
- improve one converter UX issue
- prune, consolidate, or noindex risky pages when needed
- make no change when the data does not support one

For dimension-query growth, the default action is existing-page improvement, not page expansion. Only consider a new dimension page when a query has repeated impressions, clear standalone intent, and cannot be satisfied by an existing tool, chart, or guide.

## Validation and reporting

Always run:

```bash
npm run verify
```

`npm run verify` runs the conversion tests, lint, the production build, SEO and rendered HTML checks, and the performance check. It is the required Cloudflare Workers Builds command.

Performance budgets are guardrails, not content strategy. If `performance:check` fails, reduce unnecessary payload, critical CSS, or client-side JavaScript before changing routes or adding pages.

Push validated changes to GitHub. The connected Cloudflare Worker publishes the static `out` directory and the alias Worker together. Confirm the Git-triggered deployment succeeded and check a canonical URL, a legacy alias, and a missing URL on `https://inchiscm.com`.

The final report must state:

- what changed
- why it changed
- current page count
- whether conversion tests passed
- whether `seo:check` passed
- whether the build passed
- what metric or behavior to watch tomorrow
