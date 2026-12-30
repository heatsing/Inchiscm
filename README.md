# Inch is CM V4

The site at https://inchiscm.com is a static build. Python and Jinja render the content, native browser scripts operate the tools, and 25 pages use canonical AMP. The homepage, the height directory, all 964 numeric results and 32 guide articles have separate AMP versions. Canonical result pages use the full interactive calculator for their topic. The seven navigation destinations share centered headings and descriptions. The header, tools, articles and footer use 60% of the available width from 1000px up, capped at 1280px. Smaller screens gradually reduce side margins to 4%. The converters show inputs on the left and results on the right from 1200px. Small screens show inputs first. Article content remains in one column. The guide archive lives at `/guides` and the old `/measurement-guides` path redirects there. The guide index shows a featured post followed by three columns on desktop, two on tablets and one on phones.

## Build and release

Use Node 24, Python 3.13 and npm. Run `npm ci` once. The build uses the Python environment when dependencies are available and otherwise installs requirements inside a local virtual environment.

- `npm run build:preview` creates a noindex preview. Open `review/Inchiscm-V4-Preview.html` offline or run `npm run preview` for Wrangler local development.
- `npm run verify` generates production assets, validates routes and markup, and runs the tool and Worker tests. Run `npm run test:amp` to check AMP markup. The validator can use a local copy via AMP_VALIDATOR_JS.
- Workers Builds watches main in heatsing/Inchiscm. It uses `npm run verify` and `npm run deploy`. The deploy command checks for preview directives before running Wrangler. Only out/ is served. The generated redirect map is bundled into the Worker.
- Keep the inchiscm Worker, CRAWL_DB binding, existing custom domains and daily trigger. See cloudflare/CRAWL-MONITOR.md for inventory and monitoring. The last framework-based revision is [a696ea3](https://github.com/heatsing/Inchiscm/commit/a696ea380dcf3a37f812630a6a08277dd329694c). Older reports refer to that implementation.

## Routing

The 2,526 canonical pages include all 250 restored URLs. The popular length list has 38 pairs. The 91 links in the second list follow the input unit. Eight input units cover 56 standard pairs and 680 specialized directions. Area uses 28 units and 756 ordered pairs. The 416 numeric pages come from 26 selected pairs in area_examples.py. Area tools are in the tools sitemap and numeric examples are in /sitemap-area.xml. data/protected.json pins retained paths. The full inventory at `/sitemap-index.xml` references nine topic sitemaps plus `/sitemap.xml` for five site pages and the game. The plain XML at `/sitemap.xml` lists all nine topics as related Atom links above its six page URLs. The old site and games XML paths redirect there. The full index covers 2,508 unique entries. The other 18 pages are reachable through contextual links. Both robots.txt and the crawl monitor use the full index. See review/url-map.csv after building for the 872 legacy URLs and review/measurement-map.csv for the 934 length, height and area detail pages. Local exports are excluded from Git.

Production uses the existing Google Analytics property, the original social assets and the site privacy and terms documents. Offline previews do not include analytics. Advertising remains disabled. The Worker omits analytics tags for EEA, UK, Swiss and Global Privacy Control requests. Before enabling ads, review vendor disclosures and configure the appropriate certified consent flow.

## Optional reCAPTCHA v3

Set RECAPTCHA_SITE_KEY and the encrypted RECAPTCHA_SECRET_KEY in the inchiscm Worker environment for inchiscm.com. Keep real keys out of source control. Both values are required to enable homepage assessments. The server verifies the token, action and hostname. Scores do not block tools or navigation.
