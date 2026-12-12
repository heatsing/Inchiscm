import redirects from "./.generated/redirects.json" with { type: "json" };

const canonicalOrigin = "https://inchiscm.com";

function aliasKey(pathname) {
  return pathname.replace(/\/+$/, "").replace(/%[0-9a-f]{2}/gi, (escape) => escape.toUpperCase());
}

const redirectsByPath = new Map(redirects.map((rule) => [
  aliasKey(new URL(rule.from, canonicalOrigin).pathname),
  rule,
]));

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.inchiscm.com" || (url.hostname === "inchiscm.com" && url.protocol === "http:")) {
      const target = new URL(canonicalOrigin);
      target.pathname = url.pathname;
      target.search = url.search;
      return Response.redirect(target, 301);
    }

    const rule = redirectsByPath.get(aliasKey(url.pathname));
    if (rule) {
      const target = new URL(rule.to, url);
      target.search = url.search;
      return new Response(null, {
        status: rule.status,
        headers: { Location: `${target.pathname}${target.search}${target.hash}` },
      });
    }

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404 || (request.method !== "GET" && request.method !== "HEAD")) return asset;

    // Fetch the exported error page directly so missing URLs keep their original path.
    const errorPage = await env.ASSETS.fetch(new Request(new URL("/404", url), { method: request.method }));
    return new Response(errorPage.body, { status: 404, headers: errorPage.headers });
  },
};

export default worker;
