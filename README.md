# Inch is CM

A fast, static-first inch and centimeter conversion platform built with Next.js App Router.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production checks

```bash
npm run verify
```

`verify` runs conversion tests, lint, the production build, SEO and rendered HTML checks, and performance checks.

## SEO architecture

- Core converter, chart, height, and screen routes are statically rendered.
- Exact inch, decimal-inch, centimeter, and height pages are generated from shared conversion data.
- `sitemap.xml` includes all indexable static routes.
- Query-string converter states canonicalize to the core converter route.
- Conversion factors, height output, fractional inches, and screen geometry have regression tests.
- JSON-LD covers WebPage and BreadcrumbList on every indexable route, WebSite on the homepage, and WebApplication on tools. Free converters do not emit Offer. Thin numeric templates keep visible FAQs but omit FAQPage schema.

Long-term operating guidance is defined in:

- `SEO-OPERATING-RULES.md`
- `CONTENT-GEO-RULES.md`
- `CODEX-DAILY-WORKFLOW.md`
- `ROADMAP.md`

The global `metadataBase` assumes production is served from `https://inchiscm.com`.

## Monetization status

AdSense is intentionally paused until the site has stable organic traffic. The live site contains no real AdSense integration and renders no visible advertising placeholders. SEO quality, indexing, trust, and converter usability remain the current priorities.

## Cloudflare Workers deployment

Cloudflare serves the Next.js static export in `out` using `wrangler.jsonc`. Static Assets serves published pages and files, redirects HTML paths with a trailing slash using 307, and applies `public/_headers`. The fallback Worker handles permanent 301s from the build-generated alias map in `cloudflare/.generated/redirects.json`. Unmatched URLs return the exported 404 page with status 404. Approved page ranges are governed by `seo-page-policy.json`. [Static Assets HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/#drop-trailing-slashes)

Run `npm run verify` and then `npm run preview` to test the built site locally with Wrangler. For production, connect the GitHub repository in **Workers & Pages → Create application → GitHub**, or connect it under the existing Worker's build settings. Use these settings. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)

| Setting | Value |
| --- | --- |
| Worker name | `inchiscm` |
| Root directory | Repository root |
| GitHub repository | `heatsing/Inchiscm` |
| Production branch | `main` |
| Node.js | `NODE_VERSION=24` in build variables |
| Build command | `npm run verify` |
| Deploy command | `npm run deploy` |

### Production cutover

1. Before pushing the migration to the shared production branch, lock the current version in **Netlify → Deploys → Lock to stop auto publishing**. Record the published deployment and keep the Netlify site and both of its custom domains available during the transition. [Manage Netlify deploys](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/)
2. Push the migration through GitHub and verify the deployed build at its `workers.dev` URL. Check the homepage, a published converter URL, legacy alias redirects, custom 404, static-cache and security headers, `robots.txt`, `sitemap.xml`, and converter interaction. The exported canonical and sitemap URLs should use `https://inchiscm.com`.
3. Add `inchiscm.com` to Cloudflare with a full DNS setup. Export the current DNS zone and copy and verify its records in Cloudflare, including any mail and service records. Initially keep the website's apex and `www` records DNS-only and pointed at Netlify. The current delegation uses `dns23.hichina.com` and `dns24.hichina.com`. Replace those nameservers with the pair assigned by Cloudflare at the domain registrar, then wait for the Cloudflare zone to become **Active**. If DNSSEC is enabled, follow Cloudflare's DS record transition before changing nameservers. [Full DNS setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
4. Prepare the canonical-host redirect below. In **Workers & Pages → inchiscm → Settings → Domains & Routes → Add → Custom Domain**, bind `inchiscm.com` and `www.inchiscm.com`. Replace the old website DNS records for those two hostnames at cutover. In particular, remove the old `www` CNAME as you add its binding because Cloudflare cannot create a Custom Domain on a hostname with an existing CNAME. Cloudflare creates the DNS records and provisions the certificates for these bindings. Verify TLS and the checks below on both hostnames. [Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
5. Keep the locked Netlify deployment available until DNS has propagated and production checks pass. If the initial cutover fails, disable the new redirect as needed, remove the two Worker Custom Domain bindings, and restore the saved Netlify website records in Cloudflare DNS, including their original DNS-only behavior. If authoritative DNS itself must be rolled back, restore the former nameservers and corresponding DNSSEC state with the registrar. For later application-only regressions, roll back the Worker to a previous successful deployment. [Workers rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

### Canonical host redirect

In the `inchiscm.com` zone, create a **Rules → Redirect Rule** using a **Custom filter expression**.

```text
(http.host eq "www.inchiscm.com") or (http.host eq "inchiscm.com" and not ssl)
```

Set the target URL to **Dynamic** with `concat("https://inchiscm.com", http.request.uri.path)`. Set the status to **301** and enable **Preserve query string**. The rule applies to proxied requests. Let this rule handle HTTP upgrades for the two site hostnames and verify whether **Always Use HTTPS** or another redirect produces an extra hop. HSTS can upgrade a browser request before it reaches Cloudflare, so use `curl` to verify the edge behavior. [Cloudflare Single Redirects](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/)

After cutover, verify these responses using the production host and confirm that the HTTPS apex preserves the intended security and cache headers.

| Request | Expected response |
| --- | --- |
| `https://inchiscm.com/5-7-in-cm` | 200 with self-referencing canonical |
| `https://inchiscm.com/5-7-in-cm/` | 307 to `/5-7-in-cm` |
| `https://inchiscm.com/5-feet-7-inches-in-cm?ref=check` | 301 to `/5-7-in-cm?ref=check` |
| `https://inchiscm.com/6%2C11-in-cm` | 301 to `/6-11-in-cm` |
| `https://inchiscm.com/888888-inches-to-cm` | 404 with the custom error page |
| `http://inchiscm.com/5-7-in-cm?ref=check` | 301 to `https://inchiscm.com/5-7-in-cm?ref=check` |
| `http://www.inchiscm.com/5-7-in-cm?ref=check` | 301 to `https://inchiscm.com/5-7-in-cm?ref=check` |
| `https://www.inchiscm.com/5-7-in-cm?ref=check` | 301 to `https://inchiscm.com/5-7-in-cm?ref=check` |
