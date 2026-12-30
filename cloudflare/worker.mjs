import { observe, refresh } from "./crawl-monitor.mjs";
import { assessHomepage, enableHomepageAssessment, configured } from "./recaptcha.mjs";
import redirects from "./.generated/redirects.json" with { type: "json" };

const canonicalOrigin = "https://inchiscm.com";

function aliasKey(pathname) {
  return pathname.replace(/\/+$/, "").replace(/%[0-9a-f]{2}/gi, (escape) => escape.toUpperCase());
}

// Encoded punctuation and Unicode aliases can normalize to one browser URL.
// Reject conflicting targets instead of silently dropping an older rule.
const redirectsByPath = new Map();
for (const { from, to, status } of redirects) {
  const key = aliasKey(new URL(from, canonicalOrigin).pathname);
  const existing = redirectsByPath.get(key);
  if (!/^\/(?!\/)/.test(to) || ![301, 302].includes(status) || existing && (existing.to !== to || existing.status !== status)) {
    throw new Error(`Invalid or conflicting redirect: ${from}`);
  }
  redirectsByPath.set(key, { to, status });
}

// Keep older XML references working after grouping results by navigation topic.
// The former size list split into two topics, so redirect it to the index.
for (const group of ['cm-to-inches','inches-to-cm','mm-to-inches','inches-to-mm','meters-to-feet','feet-to-cm']) {
  redirectsByPath.set('/sitemap-' + group + '.xml', {to:'/sitemap-length.xml', status:301});
}
redirectsByPath.set('/sitemap-heights.xml', {to:'/sitemap-height.xml', status:301});
redirectsByPath.set('/sitemap-sizes.xml', {to:'/sitemap-index.xml', status:301});
for (const group of ['site','games']) {
  redirectsByPath.set('/sitemap-' + group + '.xml', {to:'/sitemap.xml', status:301});
}

// Do not start optional Google measurement in these regions without a consent flow.
// Keep this decision on the request, including for AMP pages and their paired URLs.
const optInRegions = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
function withholdTracking(request) {
  if (request.headers.get("Sec-GPC") === "1") return true;
  const cf = request.cf;
  if (!cf) return false; // Unit tests and local requests without a Cloudflare edge.
  return !cf.country || cf.country === "XX" || cf.country === "T1" ||
    cf.isEUCountry === "1" || optInRegions.has(cf.country);
}

function withoutAnalytics(asset) {
  const headers = new Headers(asset.headers);
  for (const name of ["Content-Length", "ETag", "Last-Modified"]) headers.delete(name);
  headers.set("Cache-Control", "private, no-store");
  const remove = { element(node) { node.remove(); } };
  return new HTMLRewriter()
    .on('script[src^="https://www.googletagmanager.com/gtag/js"]', remove)
    .on('script[src="/assets/analytics.js"]', remove)
    .on('script[custom-element="amp-analytics"]', remove)
    .on("amp-analytics", remove)
    .transform(new Response(asset.body, { status: asset.status, headers }));
}

async function serve(request, env) {
  const url = new URL(request.url);
  const canonicalize = url.hostname === "www.inchiscm.com" ||
    (url.hostname === "inchiscm.com" && url.protocol === "http:");
  const destination = redirectsByPath.get(aliasKey(url.pathname));
  if (destination || canonicalize) {
    const target = new URL(canonicalOrigin);
    if (destination) {
      const route = new URL(destination.to, canonicalOrigin);
      target.pathname = route.pathname;
      target.hash = route.hash;
    } else {
      target.pathname = url.pathname;
    }
    target.search = url.search;
    const location = canonicalize ? target.href : target.pathname + target.search + target.hash;
    return new Response(null, { status: destination?.status ?? 301, headers: { Location: location } });
  }

  const assess = url.origin === canonicalOrigin && configured(env);
  if (assess && url.pathname === "/api/recaptcha") return assessHomepage(request, env, url);
  const restrict = request.method === "GET" && withholdTracking(request);
  let assetRequest = request;
  if (restrict && (request.headers.has("If-None-Match") || request.headers.has("If-Modified-Since"))) {
    const headers = new Headers(request.headers);
    headers.delete("If-None-Match");
    headers.delete("If-Modified-Since");
    assetRequest = new Request(request, { headers });
  }
  const asset = await env.ASSETS.fetch(assetRequest);
  if (restrict && asset.ok && url.pathname !== "/404" &&
      /^text\/html\b/i.test(asset.headers.get("Content-Type"))) {
    return withoutAnalytics(asset);
  }
  if (assess && url.pathname === "/" && request.method === "GET" && asset.status === 200 &&
      /^text\/html\b/i.test(asset.headers.get("Content-Type"))) {
    return enableHomepageAssessment(asset, env.RECAPTCHA_SITE_KEY);
  }
  if (request.method !== "GET" && request.method !== "HEAD") return asset;
  if (url.pathname === "/404" && asset.ok) {
    return new Response(asset.body, { status: 404, headers: asset.headers });
  }
  if (asset.status !== 404) return asset;

  // Fetch the exported error page directly so missing URLs keep their original path.
  const errorPage = await env.ASSETS.fetch(new Request(new URL("/404", url), { method: request.method }));
  return new Response(errorPage.body, { status: 404, headers: errorPage.headers });
}

const worker = {
  async fetch(request, env, ctx) {
    const start = Date.now();
    let status = 500;
    try {
      const response = await serve(request, env);
      status = response.status;
      return response;
    } finally {
      if (ctx && env.CRAWL_DB) {
        ctx.waitUntil(observe(request, env, status, start, Date.now()).catch(() => {
          console.error("Crawler observation failed. Check D1 and the scheduled IP range update.");
        }));
      }
    }
  },
  async scheduled(_event, env) {
    if (env.CRAWL_DB) await refresh(env);
  },
};

export default worker;
