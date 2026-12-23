import { compileRanges, crawlerKind } from "./google-crawler.mjs";

const networkList = "https://developers.google.com/static/crawling/ipranges/common-crawlers.json";
const hour = 3600_000;
const localTime = (now) => new Date(now + 8 * hour).toISOString().slice(0, 23).replace("T", " ");
let cache;

async function verified(db, address, now) {
  // Keep only compiled public ranges in the isolate. Never share in-flight requests across invocations.
  if (!cache || cache.until <= now || cache.db !== db) {
    const record = await db.prepare("SELECT checked_ms, ranges FROM crawl_networks WHERE id = 1").first();
    if (!record || now - record.checked_ms >= 48 * hour) throw new Error("Google IP list needs a refresh");
    cache = { db, until: Math.min(now + hour, record.checked_ms + 48 * hour), contains: compileRanges(JSON.parse(record.ranges)) };
  }
  return cache.contains(address);
}

export async function observe(request, env, status, start, end) {
  if (request.method !== "GET" || !env.CRAWL_DB) return;
  const kind = crawlerKind(request.headers.get("user-agent"));
  if (!kind || request.headers.has("cf-worker")) return;
  const ip = request.headers.get("cf-connecting-ip");
  const url = new URL(request.url);
  if (!ip || url.origin !== "https://inchiscm.com") return;
  // Only document requests. No queries, IPs, full user agents, referrers or arbitrary user input.
  const path = url.pathname;
  if (!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*\/?$/.test(path) || path.length > 180) return;
  const db = env.CRAWL_DB;
  if (!(await verified(db, ip, start))) return;
  const at = localTime(start);
  const elapsed = Math.max(0, end - start);
  const batch = [db.prepare(`
    INSERT INTO crawl_counts(day, kind, path, status, hits, total_ms, max_ms, first_at, last_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)
    ON CONFLICT(day, kind, path, status) DO UPDATE SET
      hits = hits + 1, total_ms = total_ms + excluded.total_ms,
      max_ms = max(max_ms, excluded.max_ms), first_at = min(first_at, excluded.first_at),
      last_at = max(last_at, excluded.last_at)
  `).bind(at.slice(0, 10), kind, path, status, elapsed, elapsed, at, at)];
  if (kind === "googlebot") {
    batch.push(db.prepare(`
      UPDATE crawl_inventory SET
        first_seen = min(coalesce(first_seen, ?), ?),
        last_status = CASE WHEN last_seen IS NULL OR last_seen <= ? THEN ? ELSE last_status END,
        last_seen = max(coalesce(last_seen, ?), ?)
      WHERE path = ?
    `).bind(at, at, at, status, at, at, path));
  }
  await db.batch(batch);
}

// Scheduled at 00:15 China time. An invalid feed cannot replace the last valid snapshot.
export async function refresh(env, now = Date.now(), fetcher = fetch) {
  const [feed, sitemap] = await Promise.all([
    fetcher(networkList, { redirect: "error", signal: AbortSignal.timeout(12000) }),
    env.ASSETS.fetch(new Request("https://inchiscm.com/sitemap.xml")),
  ]);
  if (!feed.ok || !sitemap.ok) throw new Error("Crawl monitor data unavailable");
  const list = await feed.json();
  compileRanges(list);
  if (!list.creationTime || !list.prefixes.some(p => p.ipv4Prefix) || !list.prefixes.some(p => p.ipv6Prefix)) {
    throw new Error("Incomplete Google IP ranges");
  }
  const xml = await sitemap.text();
  const paths = [...xml.matchAll(/<loc>https:\/\/inchiscm\.com(\/[^<]*)<\/loc>/g)].map(m => m[1]);
  if (!paths.includes("/") || !xml.includes("</urlset>") || paths.length !== new Set(paths).size ||
      paths.length !== (xml.match(/<loc>/g) || []).length) throw new Error("Invalid sitemap inventory");
  const packed = JSON.stringify(paths);
  const db = env.CRAWL_DB;
  await db.batch([
    db.prepare("INSERT OR REPLACE INTO crawl_networks(id,checked_ms,ranges) VALUES(1,?,?)")
      .bind(now, JSON.stringify(list)),
    db.prepare("UPDATE crawl_inventory SET active=0 WHERE active=1 AND path NOT IN (SELECT value FROM json_each(?))").bind(packed),
    db.prepare(`INSERT INTO crawl_inventory(path) SELECT value FROM json_each(?) WHERE 1
      ON CONFLICT(path) DO UPDATE SET active=1 WHERE active=0`).bind(packed),
    db.prepare("DELETE FROM crawl_counts WHERE day < ?").bind(localTime(now - 89 * 24 * hour).slice(0, 10)),
    db.prepare("INSERT OR REPLACE INTO crawl_health(id,updated_at,source_date,prefix_count,page_count) VALUES(1,?,?,?,?)")
      .bind(localTime(now), list.creationTime, list.prefixes.length, paths.length),
  ]);
  cache = undefined;
}
