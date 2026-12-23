-- Private D1 database. All day boundaries and timestamps use Asia/Shanghai.
CREATE TABLE IF NOT EXISTS crawl_inventory (
  path TEXT PRIMARY KEY, active INTEGER NOT NULL DEFAULT 1,
  first_seen TEXT, last_seen TEXT, last_status INTEGER
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS crawl_counts (
  day TEXT NOT NULL, kind TEXT NOT NULL, path TEXT NOT NULL, status INTEGER NOT NULL,
  hits INTEGER NOT NULL, total_ms INTEGER NOT NULL, max_ms INTEGER NOT NULL,
  first_at TEXT NOT NULL, last_at TEXT NOT NULL,
  PRIMARY KEY (day, kind, path, status)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS crawl_health (
  id INTEGER PRIMARY KEY CHECK(id = 1), updated_at TEXT NOT NULL,
  source_date TEXT NOT NULL, prefix_count INTEGER NOT NULL, page_count INTEGER NOT NULL
);

CREATE VIEW IF NOT EXISTS googlebot_daily AS
SELECT c.day,
  SUM(c.hits) AS requests,
  COUNT(DISTINCT i.path) AS unique_pages,
  COUNT(DISTINCT CASE WHEN substr(i.first_seen,1,10) = c.day THEN i.path END) AS first_seen_pages,
  COUNT(DISTINCT CASE WHEN substr(i.first_seen,1,10) < c.day THEN i.path END) AS returning_pages,
  SUM(CASE WHEN i.path IS NOT NULL THEN c.hits ELSE 0 END) - COUNT(DISTINCT i.path) AS same_day_repeats,
  SUM(CASE WHEN c.status = 403 THEN c.hits ELSE 0 END) AS http_403,
  SUM(CASE WHEN c.status = 404 THEN c.hits ELSE 0 END) AS http_404,
  SUM(CASE WHEN c.status = 429 THEN c.hits ELSE 0 END) AS http_429,
  SUM(CASE WHEN c.status >= 500 THEN c.hits ELSE 0 END) AS http_5xx,
  ROUND(1.0 * SUM(c.total_ms) / SUM(c.hits), 1) AS avg_worker_ms,
  MAX(c.max_ms) AS max_worker_ms
FROM crawl_counts c LEFT JOIN crawl_inventory i ON i.path = c.path
WHERE c.kind = 'googlebot' GROUP BY c.day ORDER BY c.day DESC;

CREATE VIEW IF NOT EXISTS googlebot_pages AS
SELECT path, first_seen, last_seen, last_status,
  CAST(julianday('now','+8 hours') - julianday(last_seen) AS INTEGER) AS days_since_visit
FROM crawl_inventory WHERE active = 1 ORDER BY last_seen ASC, path;

CREATE VIEW IF NOT EXISTS googlebot_errors AS
SELECT day, path, status, hits, last_at, max_ms FROM crawl_counts
WHERE kind = 'googlebot' AND status >= 400 ORDER BY last_at DESC;

CREATE VIEW IF NOT EXISTS inspection_activity AS
SELECT day, path, status, hits, last_at FROM crawl_counts
WHERE kind = 'inspection' ORDER BY last_at DESC;

-- Only the public range list from Google is stored, never the requesting IP.
CREATE TABLE IF NOT EXISTS crawl_networks (
  id INTEGER PRIMARY KEY CHECK(id = 1), checked_ms INTEGER NOT NULL, ranges TEXT NOT NULL
);
