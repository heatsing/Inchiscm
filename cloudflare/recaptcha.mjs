const google = "https://www.google.com/recaptcha/";
const maxBytes = 8192;

export function configured(env) {
  return typeof env.RECAPTCHA_SITE_KEY === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(env.RECAPTCHA_SITE_KEY) &&
    typeof env.RECAPTCHA_SECRET_KEY === "string" && !!env.RECAPTCHA_SECRET_KEY.trim();
}

export function enableHomepageAssessment(asset, siteKey) {
  const headers = new Headers(asset.headers);
  const policy = headers.get("Content-Security-Policy");
  if (policy) {
    // Extend the existing static asset policy only for this response.
    const sources = {
      "script-src": google + " https://www.gstatic.com/recaptcha/",
      "frame-src": google + " https://recaptcha.google.com/recaptcha/",
      "connect-src": google,
    };
    const rules = policy.split(";").map(rule => rule.trim()).filter(Boolean);
    for (const [name, extra] of Object.entries(sources)) {
      const i = rules.findIndex(rule => rule.startsWith(name + " "));
      if (i < 0) rules.push(name + " 'self' " + extra);
      else rules[i] += " " + extra;
    }
    headers.set("Content-Security-Policy", rules.join("; "));
  }
  for (const name of ["Content-Length", "ETag", "Last-Modified"]) headers.delete(name);
  headers.set("Cache-Control", "no-cache");
  return new HTMLRewriter().on("head", {
    element(head) {
      head.append(`<script defer src="/assets/recaptcha.js" data-sitekey="${siteKey}"></script>`, { html: true });
    },
  }).transform(new Response(asset.body, { headers }));
}

// Only the token crosses this boundary. The Google dashboard handles reporting.
export async function assessHomepage(request, env, url) {
  const reply = status => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  const headers = request.headers;
  if (request.method !== "POST") return reply(405);
  if (headers.get("Origin") !== url.origin ||
      (headers.has("Sec-Fetch-Site") && headers.get("Sec-Fetch-Site") !== "same-origin")) return reply(403);
  if (url.search || !request.body || headers.has("Content-Encoding") ||
      !/^text\/plain(?:;|$)/i.test(headers.get("Content-Type"))) return reply(400);
  if (Number(headers.get("Content-Length")) > maxBytes) return reply(413);

  let token = "", size = 0;
  try {
    const decoder = new TextDecoder();
    for await (const bytes of request.body) {
      size += bytes.byteLength;
      if (size > maxBytes) return reply(413);
      token += decoder.decode(bytes);
    }
  } catch { return reply(400); }
  if (!/^[a-zA-Z0-9._~+/=-]{20,8192}$/.test(token)) return reply(400);

  try {
    const result = await fetch(google + "api/siteverify", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      body: new URLSearchParams({ secret: env.RECAPTCHA_SECRET_KEY, response: token }),
    });
    if (!result.ok) return reply(502);
    const data = await result.json();
    if (data.success !== true || data.hostname !== url.hostname || data.action !== "homepage" ||
        data["error-codes"]?.length || !Number.isFinite(data.score) || data.score < 0 || data.score > 1) {
      return reply(400);
    }
    return reply(204);
  } catch { return reply(502); }
}
