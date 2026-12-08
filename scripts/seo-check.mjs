import fs from "node:fs";
import path from "node:path";
import {
  FRACTION_CM_UNREDUCED_ALIAS_REDIRECTS,
  LEGACY_HUB_REDIRECTS,
  MISSING_PATH_404_FALLBACK,
  PROTECTED_HEIGHT_PATHS,
  UNKNOWN_PATH_SAMPLES,
  UNPUBLISHED_CM_ALIAS_SAMPLES,
  UNPUBLISHED_HEIGHT_ALIAS_SAMPLES,
  UNPUBLISHED_INCH_ALIAS_SAMPLES,
  firstMatchingPathRedirect,
  formatNetlifyRedirectsFile,
  isHostScopedRedirect,
  isMissingPath404Fallback,
  isOpenPathSplat,
  isPathLevelRedirectSplat,
  parseNetlifyRedirectsFile,
  parseNetlifyTomlRedirects,
  publishedCmAliasRedirects,
  publishedCmCanonicals,
  publishedHeightAliasRedirects,
  publishedHeightCanonicals,
  publishedInchAliasRedirects,
  publishedInchCanonicals,
  publishedPathRedirects,
  unitPairSynonymRedirects,
} from "../src/data/page-registry/inch-alias-redirects.mjs";

const root = process.cwd();
const outDir = path.join(root, "out");
const siteOrigin = "https://inchiscm.com";
const errors = [];
const dimensionDetailPattern = /^\/dimensions\/(\d+(?:-\d+)?x\d+(?:-\d+)?(?:x\d+(?:-\d+)?)?)-(inches-to-cm|cm-to-inches)$/;
const dimensionHubs = new Map([
  ["/inches-to-cm-dimensions", { direction: "in-to-cm", chartCounts: [10, 10] }],
  ["/cm-to-inches-dimensions", { direction: "cm-to-in", chartCounts: [9, 8] }],
]);
const dimensionExamples = new Map([
  ["/dimensions/8x10-inches-to-cm", {
    title: "8 × 10 Inches in cm: 20.32 × 25.4 cm | InchisCm",
    description: "8 × 10 inches = 20.32 × 25.4 cm exactly. See the width, height, area, aspect ratio, and conversion formula.",
    answer: "8 × 10 inches = 20.32 × 25.4 cm",
    quantities: ["516.128 cm²", "4:5"],
  }],
  ["/dimensions/22x14x9-inches-to-cm", {
    title: "22 × 14 × 9 Inches in cm | Luggage Dimensions",
    description: "22 × 14 × 9 inches = 55.88 × 35.56 × 22.86 cm exactly. See each converted side, volume, and the calculation formula.",
    answer: "22 × 14 × 9 inches = 55.88 × 35.56 × 22.86 cm",
    quantities: ["2,772 in³", "45,424.941408 cm³", "45.424941408 L"],
  }],
]);

const read = (file) => fs.readFileSync(file, "utf8");
const fail = (message) => errors.push(message);

function decodeEntities(value = "") {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function tagAttribute(tag, name) {
  const doubleQuoted = tag?.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
  const singleQuoted = tag?.match(new RegExp(`\\b${name}='([^']*)'`))?.[1];
  return decodeEntities((doubleQuoted ?? singleQuoted)?.trim());
}

function asciiHeightMarks(value = "") {
  return value.replaceAll("\u2032", "'").replaceAll("\u2033", '"');
}

function canonicalUrl(pathname) {
  return pathname === "/" ? `${siteOrigin}/` : `${siteOrigin}${pathname}`;
}

function normalizePath(pathname) {
  const clean = pathname.replace(/\/+$/, "");
  return clean || "/";
}

function htmlFileForPath(pathname) {
  const clean = pathname === "/" ? "index" : pathname.replace(/^\//, "");
  return path.join(outDir, `${clean}.html`);
}

function withoutScriptsAndStyles(html) {
  return html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
}

function exportedPagePaths() {
  return fs.readdirSync(outDir, { recursive: true, withFileTypes: true }).flatMap((entry) => {
    if (!entry.isFile() || !entry.name.endsWith(".html")) return [];
    const relative = path.relative(outDir, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, "/");
    if (relative.startsWith("_next/") || /^(?:404|_not-found)(?:\/index)?\.html$/.test(relative)) return [];
    return [normalizePath(`/${relative.replace(/(?:^|\/)index\.html$|\.html$/g, "")}`)];
  });
}

function schemaNodes(schema) {
  const roots = Array.isArray(schema) ? schema : [schema];
  return roots.flatMap((item) => (Array.isArray(item?.["@graph"]) ? item["@graph"] : [item]));
}

function schemaTypes(schema) {
  return schemaNodes(schema)
    .flatMap((item) => (Array.isArray(item?.["@type"]) ? item["@type"] : [item?.["@type"]]))
    .filter(Boolean);
}

function collectJsonLd(html, pathname) {
  const blocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  return blocks.flatMap(([, raw], index) => {
    try {
      return [JSON.parse(raw.replaceAll("\\u003c", "<"))];
    } catch (error) {
      fail(`Invalid JSON-LD block ${index + 1} on ${pathname}: ${error.message}`);
      return [];
    }
  });
}

function isToolPage(pathname) {
  return (
    pathname === "/"
    || /^\/\d+(?:-\d+)?-(?:inch|inches)-in-cm$/.test(pathname)
    || /^\/\d+(?:-\d+)?-cm-in-inches$/.test(pathname)
    || /^\/\d+(?:-\d+)?-in-cm$/.test(pathname)
    || /^\/\d+-feet-in-cm$/.test(pathname)
    || [
      "/inches-to-cm",
      "/cm-to-inches",
      "/inch-to-cm-chart",
      "/cm-to-inch-chart",
      "/height-chart",
      "/height-converter",
      "/screen-size-converter",
      "/inches-to-cm-dimensions",
      "/cm-to-inches-dimensions",
      "/feet-to-cm",
      "/inches-to-mm",
      "/mm-to-inches",
      "/cm-to-feet-and-inches",
    ].includes(pathname)
    || ![
      "/privacy-policy",
      "/terms-of-service",
      "/site-map",
      "/conversion-methodology",
    ].includes(pathname)
  );
}

function scanForbiddenUnicode(file, source) {
  const forbiddenCodePoints = new Map([
    [0xfffd, "replacement character"],
    [0x8133, "CJK mojibake character for multiplication sign"],
    [0x6885, "CJK mojibake character for division sign"],
    [0x922b, "CJK mojibake character for right arrow"],
    [0x922e, "CJK mojibake character for approximately sign"],
    [0x6f0f, "CJK mojibake character for copyright sign"],
    [0x8def, "CJK mojibake character for middle dot"],
    [0x923c, "CJK mojibake character for swap arrow"],
    [0x00c3, "Latin-1 mojibake marker"],
  ]);

  let index = 0;
  for (const character of source) {
    const label = forbiddenCodePoints.get(character.codePointAt(0));
    if (label) {
      fail(`${label} found in ${file} near character ${index}`);
      return;
    }
    index += character.length;
  }
}

const packageJson = JSON.parse(read(path.join(root, "package.json")));
const verifyScript = packageJson.scripts?.verify ?? "";
const buildScript = packageJson.scripts?.build ?? "";
if (!verifyScript.includes("npm run site:check")) {
  fail("npm run verify must include npm run site:check so Netlify runs the exported-HTML audit.");
}
if (!verifyScript.includes("npm run performance:check")) {
  fail("npm run verify must include npm run performance:check so Netlify enforces basic speed budgets.");
}
if (!buildScript.includes("scripts/generate-inch-alias-redirects.mjs")) {
  fail("npm run build must generate published-inch alias redirects into out/_redirects.");
}
if (!buildScript.includes("scripts/unescape-height-marks.mjs")) {
  fail("npm run build must unescape height feet/inches marks in exported HTML.");
}

const siteCheckSource = read(path.join(root, "scripts/site-check.mjs"));
if (!siteCheckSource.includes('import "./seo-check.mjs"')) {
  fail("site-check.mjs must import seo-check.mjs so deployment validation uses the full exported-HTML audit.");
}

if (fs.existsSync(path.join(root, "src/data/page-registry/inventory.ts"))) {
  fail("src/data/page-registry/inventory.ts must not exist; pageRegistry is the single route source of truth.");
}

const seoSource = read(path.join(root, "src/lib/seo.ts"));
if (/offers:\s*\{/.test(seoSource)) {
  fail("src/lib/seo.ts must not attach Offer markup to free converters.");
}

const netlifyToml = read(path.join(root, "netlify.toml"));
const netlifyRedirectBlocks = netlifyToml.split("[[redirects]]").slice(1);
function hasForcedHostRedirect(from, to) {
  return netlifyRedirectBlocks.some((block) => (
    block.includes(`from = "${from}"`)
    && block.includes(`to = "${to}"`)
    && block.includes("status = 301")
    && block.includes("force = true")
  ));
}
if (!hasForcedHostRedirect("http://www.inchiscm.com/*", "https://inchiscm.com/:splat")) {
  fail("netlify.toml must send http://www.inchiscm.com/* to https://inchiscm.com/:splat in one 301 hop.");
}
if (!hasForcedHostRedirect("https://www.inchiscm.com/*", "https://inchiscm.com/:splat")) {
  fail("netlify.toml must send https://www.inchiscm.com/* to https://inchiscm.com/:splat in one 301 hop.");
}
if (!hasForcedHostRedirect("http://inchiscm.com/*", "https://inchiscm.com/:splat")) {
  fail("netlify.toml must send http://inchiscm.com/* to https://inchiscm.com/:splat in one 301 hop.");
}
const netlifyTomlRedirects = parseNetlifyTomlRedirects(netlifyToml);
if (netlifyTomlRedirects.some((rule) => isOpenPathSplat(rule.from))) {
  fail("netlify.toml must not use a path-level splat; put missing-path 404 last in out/_redirects so published 301s still win.");
}
const tomlPathRedirects = netlifyTomlRedirects.filter((rule) => !isHostScopedRedirect(rule.from));
if (tomlPathRedirects.length > 0) {
  fail(
    `netlify.toml has ${tomlPathRedirects.length} path-level redirects (${tomlPathRedirects[0].from}); put published 301s in out/_redirects above /* /404.html 404 so they are not shadowed.`,
  );
}
if (netlifyRedirectBlocks.length > 6) {
  fail(`netlify.toml has ${netlifyRedirectBlocks.length} redirects; keep only host canonicalization here.`);
}

const synonymRedirects = JSON.parse(read(path.join(root, "src/data/page-registry/unit-pair-synonyms.json")));
const synonymPairs = Object.entries(synonymRedirects);
if (synonymPairs.length !== 13) {
  fail(`Expected 13 unit-pair synonym redirects, found ${synonymPairs.length}.`);
}
if (unitPairSynonymRedirects().length !== synonymPairs.length) {
  fail("unitPairSynonymRedirects() must match unit-pair-synonyms.json.");
}

const sitemapSource = read(path.join(root, "src/app/sitemap.ts"));
if (!sitemapSource.includes('import { pageRegistry } from "@/data/page-registry"') || !sitemapSource.includes("pageRegistry.map")) {
  fail("sitemap.ts must be generated directly from pageRegistry.");
}

const dynamicPageSource = read(path.join(root, "src/app/[slug]/page.tsx"));
if (!dynamicPageSource.includes('from "@/data/page-registry"') || !dynamicPageSource.includes("dynamicSlugParams()")) {
  fail("dynamic [slug] routes must use pageRegistry-derived dynamicSlugParams().");
}

for (const defaultAsset of ["file.svg", "globe.svg", "next.svg", "vercel.svg", "window.svg"]) {
  if (fs.existsSync(path.join(root, "public", defaultAsset))) {
    fail(`Unused default public asset should be removed: public/${defaultAsset}`);
  }
}

if (!fs.existsSync(outDir)) {
  console.error("SEO check requires final static output. Run npm run build first.");
  process.exit(1);
}

const sitemapFile = path.join(outDir, "sitemap.xml");
if (!fs.existsSync(sitemapFile)) {
  console.error("Missing out/sitemap.xml.");
  process.exit(1);
}

for (const directory of ["src", "scripts"]) {
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(?:ts|tsx|js|mjs|json|md)$/.test(entry.name)) {
        scanForbiddenUnicode(path.relative(root, file), read(file));
      }
    }
  };
  walk(path.join(root, directory));
}

const policy = JSON.parse(read(path.join(root, "seo-page-policy.json")));
const sitemapXml = read(sitemapFile);
scanForbiddenUnicode("out/sitemap.xml", sitemapXml);

const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decodeEntities(match[1]));
const sitemapPaths = sitemapUrls.map((url) => {
  try {
    const parsed = new URL(url);
    if (parsed.origin !== siteOrigin) fail(`Sitemap URL uses the wrong origin: ${url}`);
    if (parsed.search || parsed.hash) fail(`Sitemap URL contains a query or fragment: ${url}`);
    return normalizePath(parsed.pathname);
  } catch {
    fail(`Invalid sitemap URL: ${url}`);
    return "";
  }
}).filter(Boolean);
const sitemapPathSet = new Set(sitemapPaths);
const dimensionPaths = sitemapPaths.filter((pathname) => pathname.startsWith("/dimensions/"));
if (dimensionPaths.length !== 23 || dimensionPaths.some((pathname) => !dimensionDetailPattern.test(pathname))) {
  fail(`Expected 23 canonical dimension detail pages in the sitemap, got ${dimensionPaths.length}.`);
}
for (const pathname of dimensionExamples.keys()) {
  if (!sitemapPathSet.has(pathname)) fail(`Missing required dimension example ${pathname}.`);
}
for (const pathname of [
  "/dimensions/4x6-inches-to-cm", "/dimensions/11x14-inches-to-cm", "/dimensions/24x36-inches-to-cm",
  "/dimensions/18x14x12-inches-to-cm", "/dimensions/21x14x9-inches-to-cm", "/dimensions/9x14x22-inches-to-cm",
]) {
  if (sitemapPathSet.has(pathname) || fs.existsSync(htmlFileForPath(pathname))) {
    fail(`Duplicate dimension detail should use its existing comparable page: ${pathname}.`);
  }
}

const homepageLocs = sitemapUrls.filter((url) => url === siteOrigin || url === `${siteOrigin}/`);
if (homepageLocs.length !== 1 || homepageLocs[0] !== `${siteOrigin}/`) {
  fail(`Sitemap homepage must be exactly ${siteOrigin}/ once, got: ${homepageLocs.join(", ") || "(missing)"}.`);
}
for (const url of sitemapUrls) {
  if (url !== `${siteOrigin}/` && url.endsWith("/")) {
    fail(`Non-home sitemap URL must not use a trailing slash: ${url}`);
  }
}

if (sitemapPathSet.size !== sitemapPaths.length) fail("Sitemap contains duplicate URLs.");
if (sitemapPathSet.size < policy.minimumIndexableRouteCount) {
  fail(`Route count decreased: ${sitemapPathSet.size} is below the protected baseline of ${policy.minimumIndexableRouteCount}.`);
}
for (const [from, to] of synonymPairs) {
  if (sitemapPathSet.has(from)) fail(`Redirected synonym ${from} must not appear in the sitemap.`);
  if (!sitemapPathSet.has(to)) fail(`Canonical ${to} must remain in the sitemap.`);
  if (policy.guidePages.includes(from.slice(1))) fail(`Redirected synonym ${from} must leave the page-policy registry.`);
}

const expectedInchAliasRedirects = publishedInchAliasRedirects();
const expectedHeightAliasRedirects = publishedHeightAliasRedirects();
const expectedCmAliasRedirects = publishedCmAliasRedirects();
const expectedPathRedirects = publishedPathRedirects({
  inchRedirects: expectedInchAliasRedirects,
  heightRedirects: expectedHeightAliasRedirects,
  cmRedirects: expectedCmAliasRedirects,
});
const expectedInchAliasFile = formatNetlifyRedirectsFile(expectedPathRedirects);
const inchAliasRedirectsFile = path.join(outDir, "_redirects");
if (!fs.existsSync(inchAliasRedirectsFile)) {
  fail("out/_redirects is missing; npm run build must generate published-inch alias 301s.");
} else {
  const actualInchAliasFile = read(inchAliasRedirectsFile);
  if (actualInchAliasFile !== expectedInchAliasFile) {
    fail("out/_redirects does not match the published-inch alias generator.");
  }
  let generatedInchRedirects = [];
  try {
    generatedInchRedirects = parseNetlifyRedirectsFile(actualInchAliasFile);
  } catch (error) {
    fail(`out/_redirects is invalid: ${error.message}`);
  }
  const aliasRules = generatedInchRedirects.filter((rule) => !isMissingPath404Fallback(rule));
  const generatedFrom = new Map(aliasRules.map((rule) => [rule.from, rule]));
  const publishedInchCanonicalSet = new Set(publishedInchCanonicals());
  const publishedHeightCanonicalSet = new Set(publishedHeightCanonicals());
  const publishedCmCanonicalSet = new Set(publishedCmCanonicals());
  if (aliasRules.length !== expectedPathRedirects.length) {
    fail(`Expected ${expectedPathRedirects.length} published path redirects, found ${aliasRules.length}.`);
  }
  if (!isMissingPath404Fallback(generatedInchRedirects.at(-1))) {
    fail(`out/_redirects must end with ${MISSING_PATH_404_FALLBACK.from} → ${MISSING_PATH_404_FALLBACK.to} ${MISSING_PATH_404_FALLBACK.status}.`);
  }
  if (generatedInchRedirects.filter(isMissingPath404Fallback).length !== 1) {
    fail("out/_redirects must include exactly one missing-path 404 fallback.");
  }
  if (!fs.existsSync(path.join(outDir, "404.html"))) {
    fail("out/404.html is missing; unknown paths cannot hard-404.");
  }
  for (const { from, to, status } of expectedInchAliasRedirects) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== status) {
      fail(`Missing one-hop ${status} from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`Inch alias ${from} must not appear in the sitemap.`);
    if (!sitemapPathSet.has(to)) fail(`Inch canonical ${to} must remain in the sitemap.`);
    if (!publishedInchCanonicalSet.has(to)) fail(`Inch alias ${from} targets unpublished ${to}.`);
    if (publishedInchCanonicalSet.has(from)) fail(`Must not redirect live inch canonical ${from}.`);
  }
  for (const alias of UNPUBLISHED_INCH_ALIAS_SAMPLES) {
    if (generatedFrom.has(alias)) fail(`Unpublished alias ${alias} must stay 404, not redirect.`);
  }
  for (const height of PROTECTED_HEIGHT_PATHS) {
    if (generatedFrom.has(height)) fail(`Height page ${height} must not be redirected.`);
    if (!sitemapPathSet.has(height)) fail(`Height canonical ${height} must remain in the sitemap.`);
  }
  if (expectedHeightAliasRedirects.length === 0) {
    fail("Published height alias generator produced no redirects.");
  }
  for (const { from, to, status } of expectedHeightAliasRedirects) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== status) {
      fail(`Missing one-hop ${status} from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`Height alias ${from} must not appear in the sitemap.`);
    const [target, fragment] = to.split("#");
    if (!sitemapPathSet.has(target)) fail(`Height canonical ${target} must remain in the sitemap.`);
    const decimal = from.match(/^\/(\d+\.[1-9]\d*)-feet-(?:in|to)-cm$/);
    if (decimal) {
      const feet = Number(decimal[1]);
      const expectedId = "ft-" + String(feet).replace(".", "-");
      const expectedCm = Number((feet * 30.48).toFixed(4));
      const row = read(htmlFileForPath("/feet-to-cm")).split(`id="${expectedId}"`)[1]?.split("</tr>")[0];
      if (target !== "/feet-to-cm" || fragment !== expectedId || !row?.includes(`>${expectedCm} cm<`)) {
        fail(`Decimal feet alias ${from} needs an exact static answer of ${expectedCm} cm at ${to}.`);
      }
    } else if (!publishedHeightCanonicalSet.has(to)) fail(`Height alias ${from} targets unpublished ${to}.`);
    if (publishedHeightCanonicalSet.has(from)) fail(`Must not redirect live height canonical ${from}.`);
    if (publishedInchCanonicalSet.has(from)) fail(`Must not redirect live inch canonical ${from}.`);
    if (fs.existsSync(htmlFileForPath(from))) fail(`Height alias ${from} must not export indexable HTML.`);
  }
  for (const alias of UNPUBLISHED_HEIGHT_ALIAS_SAMPLES) {
    if (generatedFrom.has(alias)) fail(`Unpublished height alias ${alias} must stay 404, not redirect.`);
    if (sitemapPathSet.has(alias)) fail(`Unpublished height alias ${alias} must not appear in the sitemap.`);
  }
  if (expectedCmAliasRedirects.length === 0) {
    fail("Published cm alias generator produced no redirects.");
  }
  for (const { from, to, status } of expectedCmAliasRedirects) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== status) {
      fail(`Missing one-hop ${status} from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`CM alias ${from} must not appear in the sitemap.`);
    if (!sitemapPathSet.has(to)) fail(`CM canonical ${to} must remain in the sitemap.`);
    if (!publishedCmCanonicalSet.has(to)) fail(`CM alias ${from} targets unpublished ${to}.`);
    if (publishedCmCanonicalSet.has(from)) fail(`Must not redirect live cm canonical ${from}.`);
    if (publishedInchCanonicalSet.has(from)) fail(`Must not redirect live inch canonical ${from}.`);
    if (publishedHeightCanonicalSet.has(from)) fail(`Must not redirect live height canonical ${from}.`);
    if (fs.existsSync(htmlFileForPath(from))) fail(`CM alias ${from} must not export indexable HTML.`);
  }
  for (const alias of UNPUBLISHED_CM_ALIAS_SAMPLES) {
    if (generatedFrom.has(alias)) fail(`Unpublished cm alias ${alias} must stay 404, not redirect.`);
    if (sitemapPathSet.has(alias)) fail(`Unpublished cm alias ${alias} must not appear in the sitemap.`);
  }
  for (const [from, to] of synonymPairs) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== 301) {
      fail(`Missing one-hop 301 from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`Redirected synonym ${from} must not appear in the sitemap.`);
    if (!sitemapPathSet.has(to)) fail(`Canonical ${to} must remain in the sitemap.`);
  }
  for (const { from, to } of LEGACY_HUB_REDIRECTS) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== 301) {
      fail(`Missing one-hop 301 from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`Hub alias ${from} must not appear in the sitemap.`);
    if (!sitemapPathSet.has(to)) fail(`Hub canonical ${to} must remain in the sitemap.`);
  }
  if (FRACTION_CM_UNREDUCED_ALIAS_REDIRECTS.length !== 3) {
    fail(`Expected 3 unreduced-eighth fraction aliases, found ${FRACTION_CM_UNREDUCED_ALIAS_REDIRECTS.length}.`);
  }
  for (const { from, to, status } of FRACTION_CM_UNREDUCED_ALIAS_REDIRECTS) {
    const actual = generatedFrom.get(from);
    if (!actual || actual.to !== to || actual.status !== status) {
      fail(`Missing one-hop ${status} from ${from} to ${to} in out/_redirects.`);
    }
    if (sitemapPathSet.has(from)) fail(`Unreduced fraction alias ${from} must not appear in the sitemap.`);
    if (!sitemapPathSet.has(to)) fail(`Reduced fraction canonical ${to} must remain in the sitemap.`);
    if (policy.guidePages.includes(from.slice(1))) fail(`Unreduced fraction alias ${from} must leave the page-policy registry.`);
    if (fs.existsSync(htmlFileForPath(from))) fail(`Unreduced fraction alias ${from} must not export indexable HTML.`);
  }
  if (aliasRules.some((rule) => isPathLevelRedirectSplat(rule) || rule.from.includes("*") || rule.from.includes(":"))) {
    fail("Published path redirects must not use splat or placeholder patterns.");
  }
  const combinedRedirects = [...generatedInchRedirects, ...netlifyTomlRedirects];
  for (const pathname of UNKNOWN_PATH_SAMPLES) {
    const hit = firstMatchingPathRedirect(pathname, combinedRedirects);
    if (!isMissingPath404Fallback(hit)) {
      fail(`Unknown path ${pathname} must hard-404 via /* /404.html 404, got ${hit?.from} → ${hit?.to} (${hit?.status}).`);
    }
  }
  const publishedAliasSamples = [
    ["/1-inch-to-cm", "/1-inch-in-cm"],
    ["/1-inches-in-cm", "/1-inch-in-cm"],
    ["/2-inches-to-cm", "/2-inches-in-cm"],
    ["/inch-to-millimeter", "/inches-to-mm"],
    ["/inches-to-centimeters", "/inches-to-cm"],
    ["/fraction-2-8-inch-to-cm", "/fraction-1-4-inch-to-cm"],
    ["/fraction-4-8-inch-to-cm", "/fraction-1-2-inch-to-cm"],
    ["/fraction-6-8-inch-to-cm", "/fraction-3-4-inch-to-cm"],
    ["/5-feet-7-inches-in-cm", "/5-7-in-cm"],
    ["/5-foot-7-inches-in-cm", "/5-7-in-cm"],
    ["/6-feet-11-inches-in-cm", "/6-11-in-cm"],
    ["/4-foot-7-in-cm", "/4-7-in-cm"],
    ["/6-11-feet-in-cm", "/6-11-in-cm"],
    ["/6ft11-in-cm", "/6-11-in-cm"],
    ["/6ft-11in-in-cm", "/6-11-in-cm"],
    ["/6ft11in-in-cm", "/6-11-in-cm"],
    ["/6'11-in-cm", "/6-11-in-cm"],
    ["/6-11-to-cm", "/6-11-in-cm"],
    ["/6-11-en-cm", "/6-11-in-cm"],
    ["/6-11-a-cm", "/6-11-in-cm"],
    ["/5-5-to-cm", "/5-5-in-cm"],
    ["/4-7-en-cm", "/4-7-in-cm"],
    ["/6-11-feet-to-cm", "/6-11-in-cm"],
    ["/6.11-feet-in-cm", "/feet-to-cm#ft-6-11"],
    ["/6.11-feet-to-cm", "/feet-to-cm#ft-6-11"],
    ["/4-foot-7-to-cm", "/4-7-in-cm"],
    ["/4.10-feet-in-cm", "/feet-to-cm#ft-4-1"],
    ["/6-foot-4-to-cm", "/6-4-in-cm"],
    ["/how-tall-is-6-11-in-cm", "/6-11-in-cm"],
    ["/how-tall-is-6-11", "/6-11-in-cm"],
    ["/6-11-height-in-cm", "/6-11-in-cm"],
    ["/6,11-in-cm", "/6-11-in-cm"],
    ["/611-in-cm", "/6-11-in-cm"],
    ["/4,7-in-cm", "/4-7-in-cm"],
    ["/4,7-en-cm", "/4-7-in-cm"],
    ["/5,5-en-cm", "/5-5-in-cm"],
    ["/6%2C11-in-cm", "/6-11-in-cm"],
    ["/6%2c11-in-cm", "/6-11-in-cm"],
    ["/6%2C11-en-cm", "/6-11-in-cm"],
    ["/4%2C7-in-cm", "/4-7-in-cm"],
    ["/4%2c7-in-cm", "/4-7-in-cm"],
    ["/410-in-cm", "/4-10-in-cm"],
    ["/foot-to-cm", "/feet-to-cm"],
    ["/ft-to-cm", "/feet-to-cm"],
    ["/ft-to-cms", "/feet-to-cm"],
    ["/76-2-cm-to-inches", "/76-2-cm-in-inches"],
    ["/76.2-cm-to-inches", "/76-2-cm-in-inches"],
    ["/93-cm-to-inches", "/93-cm-in-inches"],
  ];
  for (const [from, to] of publishedAliasSamples) {
    const hit = firstMatchingPathRedirect(from, combinedRedirects);
    if (!hit || hit.to !== to || hit.status !== 301) {
      fail(`Published alias ${from} must 301 one hop to ${to} before the 404 fallback.`);
    }
  }
}

const titles = new Map();
const descriptions = new Map();
const heightTitleExamples = new Map([
  ["/5-3-in-cm", `5'3" in CM: 160.02 cm (Height Conversion) | InchisCm`],
  ["/4-5-in-cm", `4'5" in cm: 134.62 cm (Height Conversion) | InchisCm`],
  ["/5-4-in-cm", `5'4" in cm: 162.56 cm (Height Conversion) | InchisCm`],
]);
const inboundLinks = new Map(sitemapPaths.map((pathname) => [pathname, new Set()]));
let jsonLdBlocks = 0;
let internalLinks = 0;

for (const pathname of sitemapPaths) {
  const htmlFile = htmlFileForPath(pathname);
  if (!fs.existsSync(htmlFile)) {
    fail(`Sitemap route has no exported HTML: ${pathname}`);
    continue;
  }

  let html;
  try {
    html = read(htmlFile);
  } catch (error) {
    fail(`Exported HTML changed while validating ${pathname}: ${error.message}`);
    continue;
  }
  scanForbiddenUnicode(path.relative(root, htmlFile), html);
  const visibleHtml = withoutScriptsAndStyles(html);
  const main = visibleHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  const mainIds = [...main.matchAll(/\sid="([^"]+)"/gi)].map((match) => match[1]);
  if (!main || new Set(mainIds).size !== mainIds.length) fail(`Missing main or duplicate anchors on ${pathname}.`);
  if (/\b\d+ ft 12 in\b/.test(main.replace(/<!--.*?-->/g, ""))) fail(`Uncarried 12 inches on ${pathname}.`);
  if (pathname === "/") {
    for (const hub of ["length-converters", "height-tools", "screen-tools", "fraction-converters", "measurement-guides", "conversion-charts"]) {
      if (!main.includes(`href="/${hub}"`)) fail(`Missing contextual homepage link to /${hub}.`);
    }
  }

  const titleMatches = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  const descriptionTags = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => tagAttribute(tag, "name") === "description");
  const metaTags = [...html.matchAll(/<meta\b[^>]*>/gi)].map((match) => match[0]);
  const canonicalTags = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => tagAttribute(tag, "rel") === "canonical");
  const h1Matches = [...visibleHtml.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)];
  const h1 = decodeEntities(h1Matches[0]?.[1]?.replace(/<[^>]+>/g, "").trim());
  const expectedCanonical = canonicalUrl(pathname);
  const title = decodeEntities(titleMatches[0]?.[1]?.replace(/<[^>]+>/g, "").trim());
  const description = tagAttribute(descriptionTags[0], "content");
  const canonical = tagAttribute(canonicalTags[0], "href");

  if (titleMatches.length !== 1 || !title) fail(`Expected one non-empty title on ${pathname}.`);
  if (descriptionTags.length !== 1 || !description) fail(`Expected one non-empty meta description on ${pathname}.`);
  if (canonicalTags.length !== 1) fail(`Expected exactly one canonical on ${pathname}, found ${canonicalTags.length}.`);
  if (canonical !== expectedCanonical) fail(`Self-canonical mismatch on ${pathname}: ${canonical || "missing"}.`);
  if (h1Matches.length !== 1) fail(`Expected exactly one H1 on ${pathname}, found ${h1Matches.length}.`);
  const ogImage = metaTags.find((tag) => tagAttribute(tag, "property") === "og:image");
  const twitterCard = metaTags.find((tag) => tagAttribute(tag, "name") === "twitter:card");
  const twitterImage = metaTags.find((tag) => tagAttribute(tag, "name") === "twitter:image");
  if (!ogImage || !tagAttribute(ogImage, "content")) fail(`Missing og:image on ${pathname}.`);
  if (tagAttribute(twitterCard, "content") !== "summary_large_image") fail(`Twitter card must be summary_large_image on ${pathname}.`);
  if (!twitterImage || !tagAttribute(twitterImage, "content")) fail(`Missing twitter:image on ${pathname}.`);
  if (/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html)) fail(`Unexpected noindex on ${pathname}.`);
  if (/\{\{|\}\}|(?:^|[\s>])TODO(?:[\s<]|$)/i.test(visibleHtml)) fail(`Unresolved visible placeholder on ${pathname}.`);

  if (title) {
    const routes = titles.get(title) ?? [];
    routes.push(pathname);
    titles.set(title, routes);
  }
  if (description) {
    const routes = descriptions.get(description) ?? [];
    routes.push(pathname);
    descriptions.set(description, routes);
  }

  const schemas = collectJsonLd(html, pathname);
  jsonLdBlocks += schemas.length;
  if (schemas.length === 0) fail(`Missing JSON-LD on ${pathname}.`);
  const nodes = schemas.flatMap(schemaNodes);
  const types = schemas.flatMap(schemaTypes);
  const webPage = nodes.find((node) => {
    const type = node?.["@type"];
    return type === "WebPage" || (Array.isArray(type) && type.includes("WebPage"));
  });
  const breadcrumb = nodes.find((node) => {
    const type = node?.["@type"];
    return type === "BreadcrumbList" || (Array.isArray(type) && type.includes("BreadcrumbList"));
  });
  if (!webPage) fail(`Missing WebPage JSON-LD on ${pathname}.`);
  if (webPage && webPage.url !== expectedCanonical) fail(`WebPage JSON-LD URL mismatch on ${pathname}.`);
  if (!breadcrumb) fail(`Missing BreadcrumbList JSON-LD on ${pathname}.`);
  const breadcrumbItems = breadcrumb?.itemListElement ?? [];
  if (!breadcrumbItems.some((item) => item?.item === expectedCanonical)) {
    fail(`BreadcrumbList does not contain the canonical URL on ${pathname}.`);
  }
  if (isToolPage(pathname) && !types.includes("WebApplication")) {
    fail(`Missing WebApplication JSON-LD on tool page ${pathname}.`);
  }
  if (pathname === "/" && !types.includes("WebSite")) {
    fail("Homepage must include WebSite JSON-LD.");
  }
  if (pathname === "/game") {
    if (title !== "Inch & CM Challenge – 10 Measurement Questions | InchisCm"
      || !description.includes("10 questions")
      || h1 !== "Inch & CM Challenge") {
      fail("Measurement quiz needs the specified title, description, and H1.");
    }
    if (!visibleHtml.includes('id="quiz-rules"') || !visibleHtml.includes('id="quiz-example"') || !visibleHtml.includes("0.9525 cm")
      || !visibleHtml.includes('href="/inches-to-cm#visual-ruler"') || !visibleHtml.includes('href="/inch-to-cm-chart#printable-inch-cm"')) {
      fail("Measurement quiz rules, worked example, and links must be prerendered.");
    }
    if (!nodes.some((node) => node?.["@type"] === "WebApplication" && node.applicationCategory === "EducationalApplication")
      || types.includes("CalculatorPage")) {
      fail("Measurement quiz must use educational WebApplication structured data.");
    }
  }
  if (pathname === "/inches-to-cm" && !visibleHtml.includes('id="visual-ruler"')) {
    fail("The visual ruler must appear in the inches-to-cm HTML.");
  }
  if (pathname === "/inch-to-cm-chart" && !visibleHtml.includes('id="printable-inch-cm"')) {
    fail("The existing inch-to-cm chart must expose its printable section.");
  }
  for (const schema of schemas) {
    if (Array.isArray(schema?.["@graph"])) {
      for (const node of schema["@graph"]) {
        if (node && typeof node === "object" && Object.hasOwn(node, "@context")) {
          fail(`Nested @context in JSON-LD @graph on ${pathname}.`);
        }
      }
    }
  }
  for (const node of nodes) {
    const nodeTypes = Array.isArray(node?.["@type"]) ? node["@type"] : [node?.["@type"]];
    if (nodeTypes.includes("Offer") || node?.offers?.["@type"] === "Offer") {
      fail(`Unexpected Offer JSON-LD on ${pathname}.`);
    }
    if (nodeTypes.includes("Review") || node?.aggregateRating || node?.review) {
      fail(`Do not invent ratings or reviews JSON-LD on ${pathname}.`);
    }
  }
  const faqPageCount = nodes.filter((node) => {
    const type = node?.["@type"];
    return type === "FAQPage" || (Array.isArray(type) && type.includes("FAQPage"));
  }).length;
  if (faqPageCount > 1) fail(`Duplicate FAQPage JSON-LD on ${pathname}.`);

  const dimensionMatch = pathname.match(dimensionDetailPattern);
  if (dimensionMatch) {
    const [, size, direction] = dimensionMatch;
    const sides = size.split("x").map((side) => Number(side.replace("-", ".")));
    const sourceUnit = direction === "inches-to-cm" ? "in" : "cm";
    const unit = sourceUnit === "in" ? "cm" : "in";
    const hub = sourceUnit === "in" ? "/inches-to-cm-dimensions" : "/cm-to-inches-dimensions";
    const reverseHub = sourceUnit === "in" ? "/cm-to-inches-dimensions" : "/inches-to-cm-dimensions";
    const inputValues = [...visibleHtml.matchAll(/<input\b[^>]*>/gi)]
      .map(([tag]) => tagAttribute(tag, "type") === "number" ? Number(tagAttribute(tag, "value")) : null)
      .filter((value) => value !== null);
    if (inputValues.join(",") !== sides.join(",")) {
      fail(`Dimension converter must SSR the original sides on ${pathname}.`);
    }
    if (!/<div class="answer">[^<]+<\/div>/.test(visibleHtml) || !/<div class="formula">[\s\S]*?<\/div>/.test(visibleHtml)) {
      fail(`Dimension answer and formula must render before JavaScript on ${pathname}.`);
    }
    if (!/<figure class="dimension-diagram">\s*<svg\b[^>]*role="img"/.test(visibleHtml)) {
      fail(`Missing accessible server-rendered dimension diagram on ${pathname}.`);
    }
    const styleReady = [...html.matchAll(/<link\b[^>]*>/gi)].some(([tag]) => {
      const href = tagAttribute(tag, "href");
      if (tagAttribute(tag, "rel") !== "stylesheet" || !/^\/_next\/static\/chunks\/[^?#]+\.css$/.test(href)) return false;
      const file = path.join(outDir, href);
      return fs.existsSync(file) && read(file).includes(".dimension-diagram");
    });
    if (!styleReady) fail(`The exported diagram stylesheet must load on ${pathname}.`);
    if (!/<section class="faq">[\s\S]*?<details>/.test(visibleHtml) || faqPageCount !== 1) {
      fail(`Dimension detail FAQ must render in HTML and JSON-LD on ${pathname}.`);
    }
    const nearby = visibleHtml.match(/<h2>Nearby dimensions<\/h2>([\s\S]*?)<\/table>/)?.[1] ?? "";
    if (!/<tbody>[\s\S]*?<a\b[^>]*href="\/[^"]+"/.test(nearby)) {
      fail(`Dimension detail must include nearby sizes with crawlable links on ${pathname}.`);
    }
    if (!visibleHtml.includes(`href="${hub}#${sides.length}d"`)) fail(`Missing chart link on ${pathname}.`);
    const reverseSizes = sides.map((side) => Number((sourceUnit === "in" ? side * 2.54 : side / 2.54).toFixed(8)));
    const reverseTool = `${reverseHub}#size=${reverseSizes.join("x")}-${unit}`;
    const reverseSlug = reverseSizes.map((side) => String(side).replace(".", "-")).join("x");
    const reverseDetail = `/dimensions/${reverseSlug}-${sourceUnit === "in" ? "cm-to-inches" : "inches-to-cm"}`;
    const reverseHrefs = [...visibleHtml.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(([, href]) => decodeEntities(href));
    if (!reverseHrefs.includes(reverseTool) && !(sitemapPathSet.has(reverseDetail) && reverseHrefs.includes(reverseDetail))) {
      fail(`Dimension detail must link to a canonical reverse page or the matching prefilled reverse tool on ${pathname}.`);
    }
    const example = dimensionExamples.get(pathname);
    if (example) {
      if (title !== example.title || description !== example.description) fail(`Dimension example metadata mismatch on ${pathname}.`);
      if (!visibleHtml.includes(`<div class="answer">${example.answer}</div>`) || example.quantities.some((value) => !visibleHtml.includes(value))) {
        fail(`Dimension example must SSR the exact conversion and measurement facts on ${pathname}.`);
      }
    }
  }

  const inchMatch = pathname.match(/^\/(\d+(?:-\d+)?)-(?:inch|inches)-in-cm$/);
  const cmMatch = pathname.match(/^\/(\d+(?:-\d+)?)-cm-in-inches$/);
  const isInchOrCmNumeric = Boolean(inchMatch || cmMatch);
  const isHeightNumeric = (
    /^\/\d+(?:-\d+)?-in-cm$/.test(pathname)
    || /^\/\d+-feet-in-cm$/.test(pathname)
  ) && !isInchOrCmNumeric;
  const isExactConversion = isInchOrCmNumeric || isHeightNumeric;
  if (isExactConversion) {
    if (!/<div class="answer">[^<]+<\/div>/i.test(visibleHtml)) fail(`Missing static direct answer on ${pathname}.`);
    if (!/<div class="formula">[\s\S]*?<\/div>/i.test(visibleHtml)) fail(`Missing static worked formula on ${pathname}.`);
    const relatedHeading = /<h2>Related (?:inch|centimeter|length) conversions<\/h2>/i.test(visibleHtml);
    if (relatedHeading !== /class="related-link-sections"/i.test(visibleHtml)) {
      fail(`The related conversion heading and links must appear together on ${pathname}.`);
    }
    // Height pages intentionally include FAQPage for SERP FAQ parity; inch/cm thin templates stay without it.
    if (isInchOrCmNumeric && types.includes("FAQPage")) fail(`FAQPage JSON-LD is not allowed on thin numeric template ${pathname}.`);
  }
  if (isInchOrCmNumeric) {
    if (!/id="equivalent-units"/i.test(visibleHtml)) fail(`Missing equivalent-units module on ${pathname}.`);
    if (!/id="nearby-window"/i.test(visibleHtml)) fail(`Missing nearby published window on ${pathname}.`);
    if (!/\d+(?:\.\d+)?\s*mm/i.test(visibleHtml)) fail(`Missing millimeter equivalent on ${pathname}.`);
    const isInchRoute = Boolean(inchMatch);
    const value = Number((inchMatch ?? cmMatch)[1].replace("-", "."));
    const maximum = isInchRoute ? policy.wholeInchesMax : policy.wholeCentimetersMax;
    if (Number.isInteger(value) && value >= 1 && value <= maximum) {
      const section = visibleHtml.match(/<section\b[^>]*\bid="nearby-window"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
      const rows = [...section.matchAll(/<tr([^>]*)><td>([\s\S]*?)<\/td>/g)];
      const first = Math.max(1, value - 5);
      const expected = Array.from({ length: value + 5 - first + 1 }, (_, index) => first + index);
      const actual = rows.map(([, , cell]) => Number(cell.replace(/<[^>]*>/g, "").trim().split(" ")[0]));
      if (actual.join(",") !== expected.join(",")) {
        fail(`Nearby rows on ${pathname} must display ${expected.join(", ")} in order.`);
      } else {
        for (const [index, neighbor] of actual.entries()) {
          const [, attributes, cell] = rows[index];
          const target = isInchRoute ? `/${neighbor}-${neighbor === 1 ? "inch" : "inches"}-in-cm` : `/${neighbor}-cm-in-inches`;
          const href = cell.match(/href="([^"]+)"/)?.[1];
          const expectedHref = neighbor !== value && sitemapPathSet.has(target) ? target : undefined;
          if (href !== expectedHref || attributes.includes('aria-current="true"') !== (neighbor === value)) {
            fail(`Nearby value ${neighbor} on ${pathname} must link only to a published page and identify the current row.`);
          }
        }
      }
    }
  }
  if (inchMatch) {
    const valueText = inchMatch[1].replace("-", ".");
    const value = Number(valueText);
    const unit = value === 1 ? "Inch" : "Inches";
    const unitLower = unit.toLowerCase();
    const cm = Number((value * 2.54).toFixed(4));
    const mm = (cm * 10).toLocaleString("en-US", { maximumFractionDigits: 4 });
    const baseTitle = `${valueText} ${unit} in cm: ${cm} cm`;
    const fullTitle = `${baseTitle} (Length Conversion) | InchisCm`;
    const expectedTitle = fullTitle.length > 60 ? `${baseTitle} | InchisCm` : fullTitle;
    const expectedDescriptionLead = `${valueText} ${unitLower} = ${cm} cm exactly (${mm} mm).`;
    if (title !== expectedTitle) fail(`Inch title mismatch on ${pathname}. Expected "${expectedTitle}", got "${title}".`);
    if (!description.startsWith(expectedDescriptionLead) || !description.endsWith("inches × 2.54.")) {
      fail(`Inch description must lead with "${expectedDescriptionLead}" and retain the exact conversion factor on ${pathname}.`);
    }
  }
  if (cmMatch) {
    const centimeters = Number(cmMatch[1].replace("-", "."));
    const inches = Number((centimeters / 2.54).toFixed(4));
    const unit = inches === 1 ? "inch" : "inches";
    const rounded = Math.abs(centimeters - inches * 2.54) > Number.EPSILON * Math.max(1, centimeters) * 2;
    const qualifier = rounded ? "is approximately" : "equals exactly";
    const heading = `${centimeters} CM in Inches: ${rounded ? "≈ " : ""}${inches} in`;
    const answer = `${centimeters} centimeters is ${rounded ? "approximately" : "exactly"} ${inches} ${unit}`;
    const formula = `${centimeters} ÷ 2.54 ${rounded ? "≈" : "="} ${inches} ${unit}`;
    if (!title.startsWith(heading) || !h1.startsWith(heading)) {
      fail(`CM title and H1 must begin with "${heading}" on ${pathname}.`);
    }
    if (!description.startsWith(`${centimeters} cm ${qualifier} ${inches} ${unit}`)) {
      fail(`CM description must identify the exact or approximate result on ${pathname}.`);
    }
    if (!visibleHtml.includes(answer) || !visibleHtml.includes(formula) || visibleHtml.includes("Exact height pair")) {
      fail(`CM answer and formula must identify the exact or approximate result on ${pathname}.`);
    }
  }
  if (isHeightNumeric) {
    if (!/<section class="faq">[\s\S]*?<details>/i.test(visibleHtml)) fail(`Missing visible FAQ section on exact conversion page ${pathname}.`);
    const heightMatch = pathname.match(/^\/(\d+)-(\d+)-in-cm$/);
    const feetMatch = pathname.match(/^\/(\d+)-feet-in-cm$/);
    const feet = heightMatch ? Number(heightMatch[1]) : Number(feetMatch[1]);
    const inches = heightMatch ? Number(heightMatch[2]) : 0;
    const cm = Number(((feet * 12 + inches) * 2.54).toFixed(4)).toString();
    const faq = visibleHtml.match(/<section class="faq">[\s\S]*?<\/section>/i)?.[0] ?? "";
    const answers = [...faq.matchAll(/<details>[\s\S]*?<p>(.*?)<\/p>/gi)].map((match) => match[1]);
    const notation = inches ? `${Number((Number(`${feet}.${inches}`) * 30.48).toFixed(4))} cm` : "separate boxes";
    if (answers.length !== 3 || new Set(answers).size !== 3 || !faq.includes(notation)
      || !faq.includes(`Enter ${Math.round(Number(cm))} cm`)) {
      fail(`Height FAQ must explain the exact value, notation and whole centimeters on ${pathname}.`);
    }
    const footWord = feet === 1 ? "foot" : "feet";
    const inchWord = inches === 1 ? "inch" : "inches";
    const shortLabel = inches === 0 ? `${feet} feet` : `${feet}'${inches}"`;
    const fullLabel = inches === 0 ? `${feet} ${footWord}` : `${feet} ${footWord} ${inches} ${inchWord}`;
    const expectedTitle = heightTitleExamples.get(pathname)
      ?? `${shortLabel} in cm: ${cm} cm (Height Conversion) | InchisCm`;
    const totalInches = feet * 12 + inches;
    const expectedDescriptionLead = `${shortLabel} = ${cm} cm exactly (${fullLabel}, ${totalInches} total inches). How tall is ${shortLabel} in cm?`;
    const expectedH1 = `${shortLabel} in CM: ${cm} cm`;
    const ogTitleTag = metaTags.find((tag) => tagAttribute(tag, "property") === "og:title") ?? "";
    const twitterTitleTag = metaTags.find((tag) => tagAttribute(tag, "name") === "twitter:title") ?? "";
    const ogTitle = tagAttribute(ogTitleTag, "content");
    const twitterTitle = tagAttribute(twitterTitleTag, "content");
    if (title !== expectedTitle) fail(`Height title mismatch on ${pathname}. Expected "${expectedTitle}", got "${title}".`);
    if (!description.startsWith(expectedDescriptionLead)) {
      fail(`Height meta must lead with "${expectedDescriptionLead}" on ${pathname}.`);
    }
    if (pathname === "/5-4-in-cm" && description !== `${expectedDescriptionLead} Convert with (ft × 12 + in) × 2.54.`) {
      fail("5-foot-4 description contract changed.");
    }
    if (h1 !== expectedH1) fail(`Height H1 must include the exact cm result on ${pathname}. Expected "${expectedH1}", got "${h1}".`);
    const rawTitle = titleMatches[0]?.[1] ?? "";
    const rawH1 = h1Matches[0]?.[1] ?? "";
    if (inches !== 0) {
      if (/&#x27;|&quot;|&apos;|&#39;/.test(rawTitle) || !rawTitle.includes(`${feet}'${inches}"`)) {
        fail(`Height title on ${pathname} must contain literal ${feet}'${inches}" marks, got: ${rawTitle}`);
      }
      if (/&#x27;|&quot;|&apos;|&#39;/.test(rawH1) || !rawH1.includes(`${feet}'${inches}"`)) {
        fail(`Height H1 on ${pathname} must contain literal ${feet}'${inches}" marks, got: ${rawH1}`);
      }
      if (/&quot;/.test(ogTitleTag) || !ogTitleTag.includes(`content='${feet}\u2032${inches}"`)) {
        fail(`Height og:title on ${pathname} must use a literal inch quote without &quot;, got: ${ogTitleTag}`);
      }
      if (/&quot;/.test(twitterTitleTag) || !twitterTitleTag.includes(`content='${feet}\u2032${inches}"`)) {
        fail(`Height twitter:title on ${pathname} must use a literal inch quote without &quot;, got: ${twitterTitleTag}`);
      }
    }
    if (asciiHeightMarks(ogTitle) !== expectedTitle) fail(`Height og:title must match the page title on ${pathname}.`);
    if (asciiHeightMarks(twitterTitle) !== expectedTitle) fail(`Height twitter:title must match the page title on ${pathname}.`);
    if (!visibleHtml.includes(`${cm} cm`) && !visibleHtml.includes(`${cm} centimeters`)) {
      fail(`Height page ${pathname} is missing the exact ${cm} cm answer.`);
    }
    if (!/height conversion \(feet and inches\)/i.test(visibleHtml)) {
      fail(`Height page ${pathname} must state height (feet and inches) in visible lead text.`);
    }
    if (!visibleHtml.includes(`${shortLabel} (${fullLabel}) is exactly ${cm} cm`)) {
      fail(`Height page ${pathname} lead must use the deepened direct answer for ${shortLabel}.`);
    }
    if (isHeightNumeric && !types.includes("FAQPage")) {
      fail(`Height page ${pathname} must include FAQPage JSON-LD.`);
    }
    const heroHtml = visibleHtml.split(/class="converter-card[\s"]/)[0] ?? "";
    const ftInMark = `${feet}'${inches}"`;
    if (!new RegExp(`class="height-answer-cm"[^>]*>[\\s\\S]{0,40}${cm.replace(".", "\\.")}(?:<!-- -->)?\\s*cm`).test(heroHtml)) {
      fail(`${pathname} hero must SSR the exact ${cm} cm dual reading.`);
    }
    if (!new RegExp(`class="height-answer-ftin"[^>]*>[\\s\\S]{0,40}${feet}'${inches}"`).test(heroHtml)) {
      fail(`${pathname} hero must SSR the ${ftInMark} ft/in dual reading.`);
    }
    if (!heroHtml.includes(`(${feet} × 12 + ${inches}) × 2.54`) || !/height-answer-formula/.test(heroHtml)) {
      fail(`${pathname} hero must SSR the height formula expression.`);
    }
  }
  if (pathname === "/height-chart") {
    const rawDescriptionTag = descriptionTags[0] ?? "";
    if (/&#x27;|&quot;|&apos;|&#39;/.test(rawDescriptionTag)) {
      fail(`/height-chart meta description must not HTML-encode height range marks: ${rawDescriptionTag}`);
    }
    if (!rawDescriptionTag.includes("4'0") || !rawDescriptionTag.includes("7'0")) {
      fail(`/height-chart meta description must include literal 4'0 and 7'0 height marks.`);
    }
  }

  const shortHubPaths = [
    "/inch-vs-cm",
    "/height-tools",
    "/screen-tools",
    "/tv-size-in-cm",
    "/ppi-calculator",
    "/inch-to-mm-chart",
    "/mm-to-inch-chart",
    "/length-converters",
    "/conversion-charts",
    "/measurement-guides",
    "/mm-to-cm",
    "/cm-to-mm",
    "/fraction-converters",
    "/feet-to-meter-chart",
    "/meter-to-feet-chart",
    "/how-to-read-a-ruler",
  ];
  if (shortHubPaths.includes(pathname) && title.length < 30) {
    fail(`Hub title on ${pathname} must be lengthened to at least 30 characters, got ${title.length}: "${title}".`);
  }

  if (pathname === "/24-inches-in-cm") {
    const answer = decodeEntities(visibleHtml.match(/<div class="answer">([^<]+)<\/div>/i)?.[1]?.trim());
    const formula = decodeEntities(visibleHtml.match(/<div class="formula">([^<]+)<\/div>/i)?.[1]?.trim());
    if (h1 !== "24 Inches in CM") fail("24-inch H1 contract changed.");
    if (answer !== "24 inches is exactly 60.96 centimeters.") fail("24-inch direct-answer contract changed.");
    if (formula !== "24 × 2.54 = 60.96 cm") fail("24-inch formula contract changed.");
    if (webPage?.name !== "24 Inches in CM: 60.96 cm") fail("24-inch JSON-LD name contract changed.");
  }
  if (pathname === "/40-inches-in-cm") {
    if (title !== "40 Inches in cm: 101.6 cm (Length Conversion) | InchisCm") fail("40-inch title contract changed.");
    if (description !== "40 inches = 101.6 cm exactly (1,016 mm). How many centimeters are in 40 inches? Convert with inches × 2.54.") fail("40-inch description contract changed.");
  }

  const heightSpotChecks = {
    "/6-11-in-cm": { cm: "210.82", full: "6 feet 11 inches" },
    "/4-7-in-cm": { cm: "139.7", full: "4 feet 7 inches" },
    "/5-5-in-cm": { cm: "165.1", full: "5 feet 5 inches" },
  };
  const cmSpotChecks = {
    "/76-2-cm-in-inches": { inches: "30" },
    "/50-8-cm-in-inches": { inches: "20" },
    "/93-cm-in-inches": { inches: "36.6142" },
    "/36-cm-in-inches": { inches: "14.1732" },
  };
  if (pathname in heightSpotChecks) {
    const expected = heightSpotChecks[pathname];
    if (!title.includes(`${expected.cm} cm`)) fail(`${pathname} title must include exact ${expected.cm} cm.`);
    if (!description.includes(`${expected.cm} cm`) || !description.includes("How tall is") || !description.includes(expected.full)) {
      fail(`${pathname} meta must include How tall, exact ${expected.cm} cm, and ${expected.full}.`);
    }
    if (/Use the height calculator/i.test(description)) {
      fail(`${pathname} meta must not keep the height-calculator boilerplate.`);
    }
  }
  if (pathname in cmSpotChecks) {
    const expected = cmSpotChecks[pathname];
    if (!title.includes(`${expected.inches} in`)) {
      fail(`${pathname} title must include the exact ${expected.inches} in result.`);
    }
    if (!h1.includes(`${expected.inches} in`)) {
      fail(`${pathname} H1 must include the exact ${expected.inches} in result.`);
    }
  }

  for (const match of visibleHtml.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    const href = decodeEntities(match[1]);
    if (!href.startsWith("/")) continue;
    internalLinks += 1;
    if (/\brel="/i.test(match[0]) && /\bnofollow\b/i.test(tagAttribute(match[0], "rel"))) {
      fail(`Internal nofollow link on ${pathname}: ${href}`);
    }
    if (href.includes("?")) fail(`Internal query URL on ${pathname}: ${href}`);
    const target = normalizePath(href.split(/[?#]/, 1)[0]);
    if (!sitemapPathSet.has(target) && !["/sitemap.xml", "/robots.txt"].includes(target)) {
      fail(`Internal link target is not an indexable registered route on ${pathname}: ${href}`);
      continue;
    }
    if (target !== pathname) inboundLinks.get(target)?.add(pathname);
  }
}

const siteMapHtml = read(htmlFileForPath("/site-map"));
const siteMapHrefs = new Set([...siteMapHtml.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((match) => {
  const href = decodeEntities(match[1]);
  if (!href.startsWith("/")) return "";
  return normalizePath(href.split(/[?#]/, 1)[0]);
}).filter(Boolean));
const missingFromSiteMap = sitemapPaths.filter((pathname) => pathname !== "/site-map" && !siteMapHrefs.has(pathname));
if (missingFromSiteMap.length) {
  fail(`HTML site-map is missing ${missingFromSiteMap.length} sitemap URLs, including ${missingFromSiteMap.slice(0, 20).join(", ")}`);
}

const siteMapDimensionSection = withoutScriptsAndStyles(siteMapHtml)
  .match(/<section\b[^>]*\bid="dimensions"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
for (const pathname of dimensionPaths) {
  if (!siteMapDimensionSection.includes(`href="${pathname}"`)) {
    fail(`HTML site-map Dimension Conversions section missing ${pathname}.`);
  }
}
const homepageMarkup = withoutScriptsAndStyles(read(htmlFileForPath("/")));
for (const [hub, { direction, chartCounts }] of dimensionHubs) {
  if (!fs.existsSync(htmlFileForPath(hub))) continue;
  const hubMarkup = withoutScriptsAndStyles(read(htmlFileForPath(hub)));
  for (const [index, rowCount] of chartCounts.entries()) {
    const mode = index + 2;
    const anchor = `${hub}#${mode}d`;
    if (!homepageMarkup.includes(`href="${anchor}"`) || !siteMapDimensionSection.includes(`href="${anchor}"`)) {
      fail(`Homepage and HTML site-map must link directly to ${anchor}.`);
    }
    const section = hubMarkup.match(new RegExp(`<section\\b[^>]*\\bid="${mode}d"[^>]*>([\\s\\S]*?)<\\/section>`))?.[1] ?? "";
    const tableId = `dimension-chart-${mode}-${direction}`;
    const chart = section.match(new RegExp(`<table\\b[^>]*\\bid="${tableId}"[^>]*>([\\s\\S]*?)<\\/table>`))?.[1] ?? "";
    const rows = [...chart.matchAll(/<tr\b[^>]*\bdata-size="[^"]+"[^>]*>[\s\S]*?<\/tr>/g)];
    if (rows.length !== rowCount || rows.some(([row]) => !/<a\b[^>]*href="\/[^"]+"/.test(row))) {
      fail(`${anchor} must prerender ${rowCount} chart rows with crawlable links.`);
    }
    for (const [row] of rows) {
      const referencePath = row.match(/href="(\/[^"#]+)#dimension-reference"/)?.[1];
      if (!referencePath) continue;
      const referenceFile = htmlFileForPath(referencePath);
      if (!fs.existsSync(referenceFile) || !withoutScriptsAndStyles(read(referenceFile)).includes('id="dimension-reference"')) {
        fail(`Chart row on ${anchor} must link to the rendered reference on ${referencePath}.`);
      }
    }
    if (!section.includes(`aria-controls="${tableId}"`) || !section.includes("Download chart CSV") || !section.includes("Print reference page")) {
      fail(`${anchor} must render chart search and export controls.`);
    }
    const suffix = direction === "in-to-cm" ? "inches-to-cm" : "cm-to-inches";
    for (const pathname of dimensionPaths) {
      const [, size, pathDirection] = pathname.match(dimensionDetailPattern) ?? [];
      if (pathDirection === suffix && size.split("x").length === mode && !chart.includes(`href="${pathname}"`)) {
        fail(`${anchor} must link ${pathname} from its server-rendered chart.`);
      }
    }
  }
}

function uniqueInternalHrefs(pathname) {
  const html = read(htmlFileForPath(pathname));
  return new Set([...html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((match) => {
    const href = decodeEntities(match[1]);
    if (!href.startsWith("/")) return "";
    return normalizePath(href.split(/[?#]/, 1)[0]);
  }).filter(Boolean));
}

const inchesHubHrefs = uniqueInternalHrefs("/inches-to-cm");
const cmHubHrefs = uniqueInternalHrefs("/cm-to-inches");
if (inchesHubHrefs.size < 20) fail(`/inches-to-cm should expose grouped entry links, found ${inchesHubHrefs.size} unique internal hrefs.`);
if (cmHubHrefs.size < 20) fail(`/cm-to-inches should expose grouped entry links, found ${cmHubHrefs.size} unique internal hrefs.`);
if (inchesHubHrefs.size > 120) fail(`/inches-to-cm should stay curated, not dump the sitemap (${inchesHubHrefs.size} unique internal hrefs).`);
if (cmHubHrefs.size > 120) fail(`/cm-to-inches should stay curated, not dump the sitemap (${cmHubHrefs.size} unique internal hrefs).`);
if (![...inchesHubHrefs].some((href) => /-(?:inch|inches)-in-cm$/.test(href))) fail("/inches-to-cm is missing numeric inch children.");
if (![...inchesHubHrefs].some((href) => /^\/\d+-\d+-in-cm$/.test(href))) fail("/inches-to-cm is missing height entry links.");
if (![...cmHubHrefs].some((href) => /-cm-in-inches$/.test(href))) fail("/cm-to-inches is missing numeric cm children.");

const sampleInchHtml = read(htmlFileForPath("/2-inches-in-cm"));
if (!sampleInchHtml.includes('href="/inches-to-cm"') || !sampleInchHtml.includes('href="/inch-to-cm-chart"')) {
  fail("/2-inches-in-cm must link the parent hub and inch chart in initial HTML.");
}
const fiveInchHtml = read(htmlFileForPath("/5-inches-in-cm"));
const tenInchHtml = read(htmlFileForPath("/10-inches-in-cm"));
const fiveVisible = fiveInchHtml.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
const tenVisible = tenInchHtml.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/<div class="answer">5 inches is exactly 12.7 centimeters\.<\/div>/.test(fiveVisible)) {
  fail("/5-inches-in-cm must keep the exact 12.7 cm answer in initial HTML.");
}
if (!/<div class="answer">10 inches is exactly 25.4 centimeters\.<\/div>/.test(tenVisible)) {
  fail("/10-inches-in-cm must keep the exact 25.4 cm answer in initial HTML.");
}
if (!/id="equivalent-units"/.test(fiveVisible) || !/id="nearby-window"/.test(fiveVisible)) {
  fail("/5-inches-in-cm must include equivalent-units and nearby published window modules.");
}
if (/id="screen-entry"/.test(fiveVisible) || /id="height-entry"/.test(fiveVisible)) {
  fail("/5-inches-in-cm must not show screen or height modules.");
}
const twentyFourVisible = read(htmlFileForPath("/24-inches-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/id="screen-entry"/.test(twentyFourVisible)) fail("/24-inches-in-cm must include a screen diagonal module.");
if (!/2 ft 0 in/.test(twentyFourVisible)) fail("/24-inches-in-cm must include the 2 ft equivalent.");
if (/id="height-entry"/.test(twentyFourVisible)) fail("/24-inches-in-cm must not treat 24 inches as a height page.");
const fractionCmPages = [
  ["/fraction-1-8-inch-to-cm", "1/8", "0.3175"],
  ["/fraction-1-4-inch-to-cm", "1/4", "0.635"],
  ["/fraction-3-8-inch-to-cm", "3/8", "0.9525"],
  ["/fraction-1-2-inch-to-cm", "1/2", "1.27"],
  ["/fraction-5-8-inch-to-cm", "5/8", "1.5875"],
  ["/fraction-3-4-inch-to-cm", "3/4", "1.905"],
  ["/fraction-7-8-inch-to-cm", "7/8", "2.2225"],
];
const fractionHubHrefs = uniqueInternalHrefs("/fraction-converters");
const fractionChartHrefs = uniqueInternalHrefs("/fraction-inch-to-cm-chart");
const inchesHubWithFractions = uniqueInternalHrefs("/inches-to-cm");
for (const [pathname, fraction, cm] of fractionCmPages) {
  const html = read(htmlFileForPath(pathname));
  const visible = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const title = decodeEntities(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, "").trim());
  const h1 = decodeEntities(visible.match(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "").trim());
  const answer = decodeEntities(visible.match(/<div class="answer">([^<]+)<\/div>/i)?.[1]?.trim());
  const types = collectJsonLd(html, pathname).flatMap(schemaTypes);
  if (title !== `${fraction} Inch in CM: ${cm} cm | Fraction Converter`) fail(`${pathname} title contract changed: ${title}`);
  if (h1 !== `${fraction} Inch in CM`) fail(`${pathname} H1 contract changed: ${h1}`);
  if (answer !== `${fraction} inch is exactly ${cm} centimeters.`) fail(`${pathname} must keep the exact ${cm} cm answer in initial HTML.`);
  if (!/id="equivalent-units"/.test(visible) || !/id="nearby-window"/.test(visible)) {
    fail(`${pathname} must include equivalent-units and nearby published fraction modules.`);
  }
  if (!visible.includes('href="/fraction-inch-to-cm-chart"') || !visible.includes('href="/inches-to-cm"')) {
    fail(`${pathname} must link the fraction chart and inches-to-cm hub.`);
  }
  if (types.includes("FAQPage")) fail(`FAQPage JSON-LD is not allowed on fraction cm landing ${pathname}.`);
  if (!fractionHubHrefs.has(pathname)) fail(`/fraction-converters must link ${pathname}.`);
  if (!fractionChartHrefs.has(pathname)) fail(`/fraction-inch-to-cm-chart must link ${pathname}.`);
  if (!inchesHubWithFractions.has(pathname)) fail(`/inches-to-cm must link ${pathname}.`);
}
const quarterVisible = read(htmlFileForPath("/0-25-inch-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!quarterVisible.includes('href="/fraction-1-4-inch-to-cm"')) fail("/0-25-inch-in-cm must link the 1/4 inch cm landing.");
const halfLandingVisible = read(htmlFileForPath("/0-5-inch-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!halfLandingVisible.includes('href="/fraction-1-2-inch-to-cm"')) fail("/0-5-inch-in-cm must link the 1/2 inch cm landing.");
const threeQuarterVisible = read(htmlFileForPath("/0-75-inch-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!threeQuarterVisible.includes('href="/fraction-3-4-inch-to-cm"')) fail("/0-75-inch-in-cm must link the 3/4 inch cm landing.");
const sixtyFiveVisible = read(htmlFileForPath("/65-inches-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/id="screen-entry"/.test(sixtyFiveVisible) || !/id="height-entry"/.test(sixtyFiveVisible)) {
  fail("/65-inches-in-cm must include both screen and height modules.");
}
const halfInchVisible = read(htmlFileForPath("/0-5-inch-in-cm")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/1\/2(?:"|&quot;)/.test(halfInchVisible)) fail("/0-5-inch-in-cm must show the exact 1/2 inch fraction.");
const fiveCmVisible = read(htmlFileForPath("/5-cm-in-inches")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
const tenCmVisible = read(htmlFileForPath("/10-cm-in-inches")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (/How do you convert 5 cm to inches\?/.test(fiveCmVisible) || /Why is the inch result rounded\?/.test(tenCmVisible)) {
  fail("Numeric cm pages must not reuse number-swapped conversion FAQ blobs.");
}
if (/id="height-entry"/.test(fiveCmVisible)) fail("/5-cm-in-inches must not show a height module.");
const heightCmVisible = read(htmlFileForPath("/180-cm-in-inches")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/id="height-entry"/.test(heightCmVisible)) fail("/180-cm-in-inches must include a height entry module.");
const screenCmVisible = read(htmlFileForPath("/68-58-cm-in-inches")).replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
if (!/id="screen-entry"/.test(screenCmVisible)) fail("/68-58-cm-in-inches must include a screen diagonal module.");
if (/How do you convert 5 inches to cm\?/.test(fiveVisible) || /How do you convert 10 inches to cm\?/.test(tenVisible)) {
  fail("Numeric inch pages must not reuse number-swapped conversion FAQ blobs.");
}
if (/For everyday use you can round/.test(fiveVisible) || /For everyday use you can round/.test(tenVisible)) {
  fail("Numeric inch pages must not reuse generic rounding FAQ blobs.");
}
function faqBlob(html) {
  const section = html.match(/<section class="faq">[\s\S]*?<\/section>/i)?.[0] ?? "";
  return decodeEntities(section.replace(/<[^>]+>/g, " ").replace(/\d+(?:\.\d+)?/g, "#").replace(/\s+/g, " ").trim());
}
const fiveFaq = faqBlob(fiveVisible);
const tenFaq = faqBlob(tenVisible);
if (fiveFaq && tenFaq && fiveFaq === tenFaq) {
  fail("/5-inches-in-cm and /10-inches-in-cm share an identical FAQ blob after number normalization.");
}
const sampleHeightHtml = read(htmlFileForPath("/5-7-in-cm"));
if (!sampleHeightHtml.includes('href="/height-converter"') || !sampleHeightHtml.includes('href="/height-chart"')) {
  fail("/5-7-in-cm must link height hubs/charts in initial HTML.");
}
if (!/5(?:'|&#x27;|&apos;)7/.test(sampleHeightHtml)) {
  fail("/5-7-in-cm must keep feet-and-inches height labels in HTML.");
}
const heightTemplateChecks = [
  ["/6-11-in-cm", 6, 11, "210.82", "/6-10-in-cm", "/7-feet-in-cm", "6 × 12 + 11", "83 × 2.54"],
  ["/4-7-in-cm", 4, 7, "139.7", "/4-6-in-cm", "/4-10-in-cm", "4 × 12 + 7", "55 × 2.54"],
];
for (const [pathname, feet, inches, cm, nearHref, farHref, compact, multiply] of heightTemplateChecks) {
  const html = read(htmlFileForPath(pathname));
  const visible = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const titleRaw = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const h1Raw = visible.match(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/i)?.[1] ?? "";
  if (!/class="height-answer-cm"/.test(visible)) fail(`${pathname} must render a scannable height answer hero.`);
  if (!new RegExp(`class="height-answer-cm"[^>]*>[\\s\\S]{0,40}${cm.replace(".", "\\.")}(?:<!-- -->)?\\s*cm`).test(visible)) {
    fail(`${pathname} hero must lead with the exact ${cm} cm value.`);
  }
  const heroHtml = visible.split(/class="converter-card[\s"]/)[0] ?? "";
  if (!heroHtml.includes(`${feet}'${inches}"`) || !/height-answer-ftin/.test(heroHtml)) {
    fail(`${pathname} hero must include the ${feet}'${inches}" ft/in dual reading in the SSR answer block.`);
  }
  if (!heroHtml.includes(compact) || !heroHtml.includes(multiply) || !/height-answer-formula/.test(heroHtml)) {
    fail(`${pathname} hero must include the SSR formula expression with ${compact} and ${multiply}.`);
  }
  if (!visible.includes(compact) || !visible.includes(multiply)) {
    fail(`${pathname} must show worked formula steps with ${compact} and ${multiply}.`);
  }
  if (!visible.includes(`href="${nearHref}"`) || !visible.includes(`href="${farHref}"`)) {
    fail(`${pathname} nearby table must include crawlable links to ${nearHref} and ${farHref}.`);
  }
  if (/&#x27;|&apos;|&#39;|&quot;/.test(titleRaw) || !titleRaw.includes(`${feet}'${inches}"`)) {
    fail(`${pathname} title must keep literal ${feet}'${inches}" marks, got: ${titleRaw}`);
  }
  if (/&#x27;|&apos;|&#39;|&quot;/.test(h1Raw) || !h1Raw.includes(`${feet}'${inches}"`)) {
    fail(`${pathname} H1 must keep literal ${feet}'${inches}" marks, got: ${h1Raw}`);
  }
}
const heightHubHrefs = uniqueInternalHrefs("/height-converter");
const heightChartHrefs = uniqueInternalHrefs("/height-chart");
const homeHrefs = uniqueInternalHrefs("/");
const gscPriorityHeightHrefs = [
  "/6-11-in-cm",
  "/4-7-in-cm",
  "/5-5-in-cm",
  "/6-8-in-cm",
  "/6-1-in-cm",
  "/6-5-in-cm",
  "/4-10-in-cm",
  "/6-3-in-cm",
  "/6-6-in-cm",
  "/6-4-in-cm",
  "/6-10-in-cm",
  "/6-7-in-cm",
  "/4-8-in-cm",
  "/4-11-in-cm",
  "/4-5-in-cm",
  "/5-3-in-cm",
  "/4-2-in-cm",
  "/5-4-in-cm",
  "/4-9-in-cm",
  "/5-7-in-cm",
];
for (const href of gscPriorityHeightHrefs) {
  if (!heightHubHrefs.has(href)) fail(`/height-converter must link GSC-priority height ${href}.`);
  if (!heightChartHrefs.has(href)) fail(`/height-chart must link GSC-priority height ${href}.`);
  if (!homeHrefs.has(href)) fail(`homepage must link GSC-priority height ${href}.`);
}
const heightHubHtml = read(htmlFileForPath("/height-converter"));
const heightChartHtml = read(htmlFileForPath("/height-chart"));
const homeHtml = read(htmlFileForPath("/"));
if (!/6(?:'|&#x27;|&apos;)11/.test(heightHubHtml) || !/6(?:'|&#x27;|&apos;)5/.test(heightHubHtml)) {
  fail("/height-converter must use readable feet/inches height labels such as 6'11\" and 6'5\".");
}
if (!/6(?:'|&#x27;|&apos;)11/.test(homeHtml) || !/4(?:'|&#x27;|&apos;)5/.test(homeHtml)) {
  fail("homepage must use readable feet/inches height labels such as 6'11\" and 4'5\".");
}
if (!/5 feet 7 inches in cm/.test(heightChartHtml)) {
  fail("/height-chart must use spelled 5 feet 7 inches wording toward the canonical height page.");
}
if (!heightHubHtml.includes("Popular heights")) {
  fail("/height-converter must keep popular height links out of the calculator and in a Popular heights section.");
}

for (const sample of ["/inch-to-yard", "/fraction-1-2-inch-to-mm"]) {
  const sampleHtml = read(htmlFileForPath(sample));
  const sampleTypes = collectJsonLd(sampleHtml, sample).flatMap(schemaTypes);
  if (sampleTypes.includes("FAQPage")) {
    fail(`FAQPage JSON-LD is not allowed on templated generated page ${sample}.`);
  }
}

for (const [title, routes] of titles) {
  if (routes.length > 1) fail(`Duplicate title "${title}" on ${routes.join(", ")}.`);
}
for (const routes of descriptions.values()) {
  if (routes.length > 1) fail(`Duplicate meta description on ${routes.join(", ")}.`);
}
for (const [pathname, sources] of inboundLinks) {
  if (pathname !== "/" && sources.size < 2) fail(`${pathname} has only ${sources.size} distinct internal-link sources.`);
}

const exportedHtml = exportedPagePaths();
if (exportedHtml.length !== new Set(exportedHtml).size) fail("Static export contains duplicate HTML for a route.");
for (const pathname of exportedHtml) {
  if (!sitemapPathSet.has(pathname)) fail(`Exported indexable HTML is absent from sitemap: ${pathname}`);
}

const programmaticCount = sitemapPaths.filter((pathname) => (
  dimensionDetailPattern.test(pathname)
  || /^\/\d+(?:-\d+)?-(?:inch|inches)-in-cm$/.test(pathname)
  || /^\/\d+(?:-\d+)?-(?:mm-in-inches|inch(?:es)?-in-mm|(?:foot|feet)-to-cm|meters?-in-feet)$/.test(pathname)
  || /^\/\d+(?:-\d+)?-cm-in-inches$/.test(pathname)
  || /^\/\d+(?:-\d+)?-in-cm$/.test(pathname)
  || /^\/\d+-feet-in-cm$/.test(pathname)
  || policy.guidePages.includes(pathname.slice(1))
)).length;
if (programmaticCount > policy.maxProgrammaticPages) {
  fail(`Programmatic route count ${programmaticCount} exceeds ${policy.maxProgrammaticPages}.`);
}

if (errors.length) {
  console.error(errors.map((error) => `FAIL: ${error}`).join("\n"));
  process.exit(1);
}

console.log(`PASS: ${sitemapPaths.length} registered sitemap URLs have exported HTML.`);
console.log(`PASS: HTML site-map links ${siteMapHrefs.size} registered paths (${missingFromSiteMap.length} missing).`);
console.log(`PASS: ${titles.size} unique titles and ${descriptions.size} unique descriptions.`);
console.log(`PASS: every route has one self-canonical, one H1, and matching WebPage/Breadcrumb JSON-LD.`);
console.log(`PASS: tool routes include WebApplication JSON-LD without Offer; ${jsonLdBlocks} JSON-LD blocks parsed.`);
console.log(`PASS: JSON-LD graphs have a single @context; thin numeric templates omit FAQPage schema.`);
console.log(`PASS: netlify.toml canonicalizes www/http to https://inchiscm.com in one hop.`);
console.log(`PASS: ${synonymPairs.length} formula-grid synonym aliases 301 to dedicated canonicals in out/_redirects and are absent from the sitemap.`);
console.log(`PASS: ${expectedInchAliasRedirects.length} published-inch, ${expectedHeightAliasRedirects.length} published-height, and ${expectedCmAliasRedirects.length} published-cm 404 aliases plus hub/synonym/fraction 301s win before /* /404.html 404; unknown paths hard-404.`);
console.log(`PASS: ${internalLinks} crawlable internal links target registered routes.`);
console.log(`PASS: source and exported HTML contain no forbidden Unicode mojibake.`);
