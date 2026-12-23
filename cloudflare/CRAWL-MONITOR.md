# Googlebot crawl monitor

Use the Cloudflare D1 console for `inchiscm-crawl` from an authorized account. There is no public reporting route. The Worker uses the existing production D1 binding and its daily Cron Trigger. For a new database, apply `crawl-monitor.sql` once and run the scheduled handler to initialize the URL inventory and the network allowlist before relying on counts.

Each query works independently.

```sql
SELECT * FROM googlebot_daily ORDER BY day DESC LIMIT 30;
SELECT * FROM googlebot_pages WHERE last_seen IS NULL OR days_since_visit >= 14 ORDER BY last_seen, path;
SELECT * FROM googlebot_errors ORDER BY last_at DESC LIMIT 100;
SELECT * FROM inspection_activity ORDER BY last_at DESC LIMIT 25;
SELECT * FROM crawl_health;
```

- Dates are in China Standard Time. The scheduled refresh runs at 00:15 each day, updates the inventory from the deployed sitemap and loads [Google's common crawler IP ranges](https://developers.google.com/static/crawling/ipranges/common-crawlers.json). Investigate a missing daily refresh in the Worker's scheduled events. Ranges expire after 48 hours without a successful refresh.
- A matching Googlebot web user agent and Cloudflare connecting address are both required. Google-InspectionTool requests remain separate. Request IPs, user-agent strings and query strings are excluded from the database.
- Requests include clean page-like GET paths that reach the production Worker, including redirects and missing paths. Unique, returning and first-seen page counts use the sitemap inventory. First seen means observed since monitoring started, including unsuccessful fetches. Use last_status to check success. Same-day repeats count additional requests to the same inventoried page. Check Search Console separately for indexing.
- Empty days have no rows. A missing page observation does not establish that Google has never crawled it. Upstream WAF blocks or failures before the Worker cannot be seen here. Worker timing measures response preparation, excluding network transfer and rendering.
- Counts are aggregated by day, client type, path and HTTP status. Keep 90 calendar days of aggregates and preserve first/last observations for each registered URL across refreshes. D1 writes run in the background and never change page content or response status.
