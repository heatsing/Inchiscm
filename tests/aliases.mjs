// Run after the Python build using Node 22.12 or newer.
// Mock static assets and D1. No auth credentials or outbound requests required.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import worker from "../cloudflare/worker.mjs";
import { inventory, refresh } from "../cloudflare/crawl-monitor.mjs";
import redirects from "../cloudflare/.generated/redirects.json" with { type: "json" };
import legacy from "../data/legacy_aliases.json" with { type: "json" };

const origin = "https://inchiscm.com";
const paths = new Map(redirects.map(({ from, to }) => [from, to]));
const env = {
  ASSETS: {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === "/404") return new Response(request.method === "HEAD" ? null : "not found");
      if (path === "/") return new Response("homepage");
      return new Response(null, { status: 404 });
    }
  }
};
const hit = (path, base = origin, method = "GET") => worker.fetch(new Request(base + path, { method }), env);

test("All legacy aliases and consolidated pages route in one hop", async () => {
  assert.equal(legacy.length, 3978);
  assert.equal(redirects.length, 4181);
  assert.equal(paths.size, redirects.length);
  for(const suffix of ['', '/', '?ref=archive']){
    const res=await hit('/measurement-guides'+suffix);
    assert.equal(res.status,301);
    assert.equal(res.headers.get('Location'),suffix.startsWith('?')?'/guides'+suffix:'/guides');
  }
  const map = await hit('/site-map');
  assert.equal(map.status,301);
  assert.equal(map.headers.get('Location'),'/sitemap');
  for (const {from} of legacy) assert.ok(paths.has(from), "Missing legacy alias " + from);
  const pending=new Set(JSON.parse(readFileSync(new URL('../data/restore.json',import.meta.url),'utf8')).pending);
  assert.equal(pending.size,11);
  const temporary=new Set([...pending,...legacy.filter(a=>pending.has(a.to)).map(a=>a.from)]);
  for (const {from, to, status} of redirects) {
    assert.equal(status, temporary.has(from) ? 302 : 301);
    const target = new URL(to, origin);
    assert.equal(target.origin, origin);
    assert.equal(target.search, "", "Put pre-filled calculator state in the fragment");
    assert.ok(!paths.has(target.pathname), "Redirect chain for " + from);
    const response = await hit(from);
    assert.equal(response.status, status, from);
    assert.equal(new URL(response.headers.get("Location"), origin).href, target.href, from);
  }
});

test("Decimal feet and feet + inches remain distinct, including percent-encoded aliases", async () => {
  for (const spelling of ["/5ft7-in-cm", "/5%277-in-cm", "/5%E2%80%997-in-cm", "/5%2c7-in-cm/"]) {
    assert.equal((await hit(spelling)).headers.get("Location"), "/5-7-in-cm");
  }
  assert.match(paths.get("/5.7-feet-in-cm"), /^\/feet-to-cm#(?:ft-5-7|value=5\.7)$/);
  for (const keep of ["/5-7-in-cm", "/6-11-in-cm", "/4-7-in-cm", "/6-feet-in-cm"]) {
    assert.ok(!paths.has(keep), keep);
  }
});

test("Host and alias redirects combine, trackable queries survive, preview stays local", async () => {
  const old = "/5.7-feet-in-cm", dest = new URL(paths.get(old), origin);
  dest.search = "?utm_campaign=test&ref=owner";
  for (const host of ["http://inchiscm.com", "https://www.inchiscm.com", "http://www.inchiscm.com"]) {
    const res = await hit(old + dest.search, host);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("Location"), dest.href);
    assert.equal((await hit("/?a=b", host)).headers.get("Location"), origin + "/?a=b");
  }
  const local = await hit(old + dest.search, "http://localhost:8080");
  assert.equal(local.headers.get("Location"), dest.pathname + dest.search + dest.hash);
});

test("No fallback to the homepage for unpublished and missing paths", async () => {
  assert.equal((await hit("/")).status, 200);
  for (const path of ["/404", "/unpublished/thing", "/999999-inches-to-cm", "/5-7-inches-to-cm", "/9.11-feet-in-cm"]) {
    const res = await hit(path);
    assert.equal(res.status, 404, path);
    assert.equal(await res.text(), "not found");
    assert.equal((await hit(path, origin, "HEAD")).status, 404);
  }
});

const fixture = (list, index=false) => {
  const tag = index ? "sitemapindex" : "urlset";
  return "<" + tag + ">" + list.map(p => "<loc>" + origin + p + "</loc>").join("") + "</" + tag + ">";
};
const parts = fixture(["/maps/length.xml", "/maps/screen.xml"], true);
const mockAssets = {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/sitemap-index.xml") return new Response(parts);
    if (path.endsWith("length.xml")) return new Response(fixture(["/", "/length-converters"]));
    if (path.endsWith("screen.xml")) return new Response(fixture(["/screen-tools"]));
    return new Response(null,{status:404});
  }
};

test("Crawl monitoring reads single sitemaps or every shard and rejects partial inventories", async () => {
  const results = ["/", "/length-converters", "/screen-tools"];
  assert.deepEqual(await inventory(parts, mockAssets), results);
  assert.deepEqual(await inventory(fixture(results), mockAssets), results);
  await assert.rejects(inventory(fixture(["/missing.xml"], true), mockAssets));
  await assert.rejects(inventory(fixture(["/", "/"]), mockAssets));
  await assert.rejects(inventory(parts.replace(origin, "https://example.org"), mockAssets));
  const db = {
    prepare(sql) { return { bind: (...params) => ({ sql, params }) }; },
    async batch(queries) { assert.deepEqual(JSON.parse(queries[1].params[0]), results); }
  };
  await refresh({ CRAWL_DB: db, ASSETS: mockAssets }, Date.now(), async () => Response.json({
    creationTime: "test",
    prefixes: [{ ipv4Prefix: "192.0.2.0/24" }, { ipv6Prefix: "2001:db8::/32" }]
  }));
  await worker.scheduled({}, env);
});

test("Each resolved destination exists in the local build", () => {
  for (const dest of new Set(paths.values())) {
    const path = new URL(dest, origin).pathname;
    const file = path === "/" ? "/index.html" : path + ".html";
    assert.ok(existsSync(new URL("../out" + file, import.meta.url)) ||
              existsSync(new URL("../out" + path + "/index.html", import.meta.url)), file);
  }
});

test("Consolidation preserves legacy meaning, anchors and calculator presets", () => {
  for (const {from,to} of legacy) assert.equal(paths.get(from), paths.get(to) ?? to, from);
  for (const dest of new Set(paths.values())) {
    const [path,hash] = dest.split("#");
    if (!hash) continue;
    const html = readFileSync(new URL("../out" + path + ".html", import.meta.url),"utf8");
    if (hash.startsWith("ft-")) {
      assert.match(hash, /^ft-\d+(?:-\d+)?$/, dest);
      assert.ok(html.includes('data-tool="height"'), dest);
    } else if (hash.startsWith("size=")) {
      assert.match(hash, /^size=\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?){1,2}-(?:in|cm)$/, dest);
      assert.ok(html.includes('data-tool="dimensions"'), dest);
    } else if (hash.startsWith("screen=")) {
      assert.match(hash, /^screen=\d+(?:\.\d+)?,\d+:\d+$/, dest);
      assert.ok(html.includes('data-tool="screen"') && html.includes('value="' + hash.split(",")[1] + '"'), dest);
    } else if (hash === "diagonal") {
      assert.ok(html.includes('data-mode="diagonal"'), dest);
    } else if (hash.includes("=")) {
      assert.ok(html.includes('class="convert"'), dest);
      const params = new URLSearchParams(hash);
      assert.ok(Number(params.get('value')) > 0, dest);
      for (const [name,unit] of params) {
        if (name !== "value") assert.ok(["from","to"].includes(name) && html.includes('<option value="' + unit + '"'), dest);
      }
    } else {
      assert.ok(html.includes(' id="' + hash + '"'), dest);
    }
  }
});

test("The preview sitemap inventory contains every preserved URL, never a redirect", async () => {
  const read = path => readFileSync(new URL("../out" + path, import.meta.url), "utf8");
  const urls = new Set(await inventory(read("/sitemap-index.xml"), {
    async fetch(request) { return new Response(read(new URL(request.url).pathname)); }
  }));
  const data = key => JSON.parse(readFileSync(new URL("../data/" + key + ".json",import.meta.url),"utf8"));
  for(const entries of Object.values(data("protected"))) for(const p of entries) assert.ok(urls.has(p), p);
  for(const path of paths.keys()) assert.ok(!urls.has(path), path);
  const secondary=new Set(data("measurement_routes").cm.extraResults.map(n=>'/'+n+'-cm-in-inches'));
  for(const path of secondary) {
    assert.ok(!urls.has(path) && !paths.has(path),path);
    assert.ok(existsSync(new URL('../out'+path+'.html',import.meta.url)));
  }
  assert.equal(urls.size,1335);
  assert.ok(urls.has('/170-cm-in-inches'));
  assert.equal(paths.get('/170-cm-to-inches'),'/170-cm-in-inches');
  for(const path of data("legacy")) assert.ok(paths.has(path) || urls.has(path) || secondary.has(path), path);
});

test('Retired XML files redirect in one hop to the relevant active sitemap', async () => {
  const legacyGroups = ['cm-to-inches','inches-to-cm','mm-to-inches','inches-to-mm','meters-to-feet','feet-to-cm','heights','sizes','site','games'];
  const targets = {sizes:'/sitemap-index.xml',heights:'/sitemap-height.xml',site:'/sitemap.xml',games:'/sitemap.xml'};
  for (const group of legacyGroups) {
    const target = targets[group] || '/sitemap-length.xml';
    const r=await hit('/sitemap-'+group+'.xml');
    assert.equal(r.status,301);
    assert.equal(r.headers.get('Location'),target);
    if (group==='site' || group==='games') {
      const oldLink=await hit('/sitemap-'+group+'.xml?v=2');
      assert.equal(oldLink.status,301);
      assert.equal(oldLink.headers.get('Location'),'/sitemap.xml?v=2');
    }
    assert.ok(existsSync(new URL('../out'+target,import.meta.url)));
    assert.ok(!(await hit(target)).headers.has('Location'));
  }
});
