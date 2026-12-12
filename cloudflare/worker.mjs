import redirects from "./.generated/redirects.json" with { type: "json" };

function aliasKey(pathname) {
  return pathname.replace(/\/+$/, "").replace(/%[0-9a-f]{2}/gi, (escape) => escape.toUpperCase());
}

const redirectsByPath = new Map(redirects.map((rule) => [
  aliasKey(new URL(rule.from, "https://inchiscm.com").pathname),
  rule,
]));

const worker = {
  fetch(request, env) {
    const url = new URL(request.url);
    const rule = redirectsByPath.get(aliasKey(url.pathname));
    if (!rule) return env.ASSETS.fetch(request);

    const target = new URL(rule.to, url);
    target.search = url.search;
    return new Response(null, {
      status: rule.status,
      headers: { Location: `${target.pathname}${target.search}${target.hash}` },
    });
  },
};

export default worker;
