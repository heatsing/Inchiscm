import redirects from "./.generated/redirects.json" with { type: "json" };

function aliasKey(pathname) {
  return pathname.replace(/\/+$/, "").replace(/%[0-9a-f]{2}/gi, (escape) => escape.toUpperCase());
}

const redirectsByPath = new Map(redirects.map((rule) => [
  aliasKey(new URL(rule.from, "https://inchiscm.com").pathname),
  rule,
]));

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const rule = redirectsByPath.get(aliasKey(url.pathname));
    if (rule) {
      const target = new URL(rule.to, url);
      target.search = url.search;
      return new Response(null, {
        status: rule.status,
        headers: { Location: `${target.pathname}${target.search}${target.hash}` },
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") return env.ASSETS.fetch(request);

    // Load the error page directly so Static Assets cannot normalize a missing URL into a redirect.
    const errorPage = await env.ASSETS.fetch(new Request(new URL("/404", url), { method: request.method }));
    return new Response(errorPage.body, { status: 404, headers: errorPage.headers });
  },
};

export default worker;
