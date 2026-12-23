import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { observe, refresh } from "../cloudflare/crawl-monitor.mjs";

const start = Date.parse("2026-12-23T15:59:00Z");
const prefixes = [{ipv4Prefix: "192.0.2.0/24"}, {ipv6Prefix: "2001:db8::/32"}];
const feed = async () => Response.json({ creationTime: "2026-12-23", prefixes });
const origin = "https://inchiscm.com";
const get = (path, ua = "Googlebot/2.1", ip = "192.0.2.1", method = "GET") =>
  new Request(origin + path, { method, headers: { "user-agent": ua, "cf-connecting-ip": ip } });

async function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("../cloudflare/crawl-monitor.sql", import.meta.url), "utf8"));
  const db = {
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      return { first: () => stmt.get(), bind: (...args) => () => stmt.run(...args) };
    },
    batch(list) { return list.map(run => run()); },
  };
  const env = { CRAWL_DB: db, ASSETS: { fetch: () => new Response(`<urlset><loc>${origin}/</loc><loc>${origin}/a</loc></urlset>`) } };
  await refresh(env, start, feed);
  return { sqlite, env, one: q => sqlite.prepare(q).get() };
}

test("counts only Google IP and UA matches, and isolates inspections from natural visits", async () => {
  const { env, one } = await fixture();
  for (const r of [get("/a","Googlebot","198.51.100.2"), get("/a","Chrome"), get("/a","Googlebot","192.0.2.1","HEAD"),
    get("/a.png"),get("/_next/app"),get("/sitemap.xml"), get("/a","Googlebot","")]) await observe(r, env, 200, start, start);
  assert.equal(one("SELECT count(*) AS n FROM crawl_counts").n, 0);
  await observe(get("/a?ref=private","Google-InspectionTool/1.0","2001:db8::a"), env, 200, start, start+5);
  assert.equal(one("SELECT path FROM inspection_activity").path,"/a");
  assert.equal(one("SELECT * FROM googlebot_daily"),undefined);
  assert.equal(one("SELECT first_seen FROM googlebot_pages WHERE path='/a'").first_seen,null);
});

test("counts visits, retries, errors and first observations across Shanghai midnight", async () => {
  const { env, one } = await fixture();
  await observe(get("/a?query=ignored"), env, 200, start+40, start+60);
  await observe(get("/a"), env, 429, start, start+10);
  await observe(get("/missing"), env, 404, start, start+30);
  const today = one("SELECT * FROM googlebot_daily");
  assert.deepEqual([today.day,today.requests,today.unique_pages,today.first_seen_pages,today.same_day_repeats,
    today.http_429,today.http_404,today.avg_worker_ms,today.max_worker_ms], ["2026-12-23",3,1,1,1,1,1,20,30]);
  assert.equal(one("SELECT last_status FROM googlebot_pages WHERE path='/a'").last_status, 200);
  const then = start + 61000;
  await observe(get("/a"),env,503,then,then+12);
  await observe(get("/"),env,403,then,then+1);
  const next = one("SELECT * FROM googlebot_daily");
  assert.deepEqual([next.day,next.unique_pages,next.returning_pages,next.first_seen_pages,next.http_403,next.http_5xx], ["2026-12-24",2,1,1,1,1]);
  assert.equal(one("SELECT count(*) AS n FROM googlebot_errors").n, 4);
  await refresh(env, start+92*86400000,feed);
  assert.equal(one("SELECT count(*) AS n FROM crawl_counts").n,0);
  assert.ok(one("SELECT first_seen FROM googlebot_pages WHERE path='/a'").first_seen);
});

test("invalid updates preserve history, expired IP ranges fail closed and a refresh restores monitoring", async () => {
  const { env, one } = await fixture();
  await assert.rejects(refresh(env,start+1,async()=>Response.json({prefixes:[]})));
  await assert.rejects(refresh({...env, ASSETS: {fetch:()=>new Response("invalid")}}, start+2, feed));
  assert.equal(one("SELECT page_count FROM crawl_health").page_count, 2);
  const now = start+49*3600000;
  await assert.rejects(observe(get("/a"),env,200,now,now), /refresh/);
  await refresh(env,now,feed);
  await observe(get("/a"),env,200,now,now);
  assert.equal(one("SELECT requests FROM googlebot_daily").requests,1);
});
