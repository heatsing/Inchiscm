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
  const asset = await env.ASSETS.fetch(request);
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
