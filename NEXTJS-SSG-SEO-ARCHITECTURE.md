# Next.js SSG SEO Architecture

Last updated: 2026-12-12

## Runtime and hosting

- Next.js version: 16.3.1.
- Rendering model: App Router with static export.
- Build output: `out`.
- Cloudflare Workers Builds command: `npm run verify`.
- Cloudflare deploy command: `npm run deploy`.

The site must not require a Node.js server in production.

## Static generation

The project uses `output: "export"` and `trailingSlash: false` in `next.config.ts`. Programmatic conversion pages are generated through:

- `src/data/page-registry/index.ts` as the single typed route registry;
- `src/app/[slug]/page.tsx` with `generateStaticParams()`;
- `export const dynamicParams = false` to prevent unlisted dynamic routes.

Critical SEO content is rendered in Server Components. Interactive converters remain child Client Components.

## Route data source

Use `src/data/page-registry/index.ts` as the shared inventory for:

- dynamic slug params;
- sitemap route coverage;
- static page metadata;
- page lookup from dynamic routes;
- future route-count checks.

Use `src/data/page-registry/content.tsx`, `src/data/page-registry/generated-guides.tsx`, and `src/data/page-registry/content-profiles.json` for programmatic page content and SEO data. Metadata, H1, direct answer, formula, JSON-LD, and visible content must agree.

Do not reintroduce a separate route inventory file. The sitemap, dynamic params, and validation scripts must read from `pageRegistry` or data derived directly from it.

## Metadata and canonicals

All indexable pages must use `pageMetadata()` from `src/lib/seo.ts`.

Rules:

- `metadataBase` is `https://inchiscm.com`.
- canonical URLs are absolute and self-referencing;
- titles and descriptions must be unique;
- Open Graph and Twitter metadata must be page-specific;
- no page may canonicalize to a hub, homepage, or alternate conversion URL.

## JSON-LD

Use `graphSchema()`, `webPageSchema()`, and `webApplicationSchema()` from `src/lib/seo.ts` where appropriate. `graphSchema()` is the only JSON-LD `@context`; nested contexts inside `@graph` are stripped.

Exact conversion pages output:

- WebPage;
- BreadcrumbList;
- WebApplication when a working converter is visible.

Visible FAQ copy may remain on thin numeric templates, but those pages must not emit FAQPage schema.

Tool and unique hub/guide pages output:

- WebPage;
- WebApplication when the visible page contains a working converter;
- BreadcrumbList;
- FAQPage only when the visible FAQ is unique rather than a numeric template;
- WebSite on the homepage.

Do not add fake ratings, reviews, authors, Offer price 0, or unsupported HowTo markup.

## Redirects

The canonical redirect Worker sends `www` and HTTP apex traffic to `https://inchiscm.com` with status 301, preserving the path and query string. The Cloudflare Static Assets `drop-trailing-slash` setting redirects exported HTML paths with a trailing slash to the slashless URL with a 307. See the deployment runbook for the domain and redirect configuration. [Production cutover](README.md#production-cutover)

`scripts/generate-inch-alias-redirects.mjs` builds `cloudflare/.generated/redirects.json` after `next build`. It contains path-level 301s for length-unit synonyms, hub aliases, unreduced eighth-inch fractions, and approved wording and number variants of published inch, centimeter, and height pages. The fallback Worker reads this map for paths without a static asset and returns the custom 404 for unlisted paths. Keep the alias set limited to the published inventory. Fraction aliases such as `/fraction-2-8-inch-to-cm` and height aliases such as `/5-feet-7-inches-in-cm`, `/how-tall-is-6-11-in-cm`, and `/611-in-cm` stay out of the sitemap.

## Validation

Run before any production push:

```bash
npm run verify
```

`npm run verify` runs conversion tests, lint, `seo:check`, `meta:check`, `site:check`, `audit:post`, and `performance:check`. `seo:check` builds first and then validates the exported static HTML.
`npm run audit:pre` and `npm run audit:post` inspect exported HTML and write JSON/Markdown/CSV reports under `reports/`.

The static HTML validation must confirm:

- one title;
- one meta description;
- one absolute self-canonical;
- one H1;
- visible answer or lead content;
- valid JSON-LD with URL matching canonical;
- sitemap coverage;
- no noindex;
- canonical URLs on `https://inchiscm.com`;
- no unresolved placeholders.

## Future page rule

No indexable route may be published unless its final static HTML contains a unique title, useful description, self-referencing canonical, visible H1 and answer, valid matching JSON-LD, and sitemap entry.
