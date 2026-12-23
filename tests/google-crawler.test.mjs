import assert from "node:assert/strict";
import test from "node:test";
import { compileRanges, crawlerKind } from "../cloudflare/google-crawler.mjs";

// Synthetic networks reserved for documentation. These are not a live allowlist.
const contains = compileRanges({ prefixes: [
  { ipv4Prefix: "192.0.2.32/27" },
  { ipv4Prefix: "198.51.100.160/27" },
  { ipv4Prefix: "203.0.113.1/32" },
  { ipv6Prefix: "2001:db8:12:3400::/55" },
  { ipv6Prefix: "2001:db8::1/128" },
] });

test("separates web Googlebot from URL inspection and other agents", () => {
  assert.equal(crawlerKind("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), "googlebot");
  assert.equal(crawlerKind("Googlebot"), "googlebot");
  assert.equal(crawlerKind("Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)"), "inspection");
  for (const ua of [null, "", "Googlebot-Image/1.0", "Googlebot-News", "Googlebot-Video/1.0", "AdsBot-Google",
    "NotGooglebot", "GooglebotFake/2", "Googlebot/2.x", "Google-InspectionTool-extra", "Googlebot Google-InspectionTool"]) {
    assert.equal(crawlerKind(ua), null, ua);
  }
  assert.equal(Boolean(crawlerKind("Googlebot/2.1") && contains("192.0.2.1")), false);
});

test("IPv4 networks include the first and last addresses and keep single hosts exact", () => {
  for (const ip of ["192.0.2.32", "192.0.2.63", "198.51.100.180", "203.0.113.1"]) assert.equal(contains(ip), true, ip);
  for (const ip of ["192.0.2.31", "192.0.2.64", "203.0.113.0", "203.0.113.2", "::ffff:192.0.2.32"]) assert.equal(contains(ip), false, ip);
});

test("IPv6 matches compressed and full forms including non-nibble boundaries", () => {
  for (const ip of ["2001:db8:12:3400::", "2001:0DB8:0012:35ff:ffff:ffff:ffff:ffff", "2001:db8::1"]) assert.equal(contains(ip), true, ip);
  for (const ip of ["2001:db8:12:33ff:ffff:ffff:ffff:ffff", "2001:db8:12:3600::", "2001:db8::2"]) assert.equal(contains(ip), false, ip);
});

test("rejects ambiguous, forwarded or malformed source headers", () => {
  for (const ip of [null, undefined, 123, "", "192.0.2.32, 1.2.3.4", "192.0.2.32:80", "192.0.2.032", "192.0.2.256",
    "0xc0000220", "192.0.2.32 ", "2001:db8:::1", "2001:db8::1%eth0", "[2001:db8::1]", "2001:db8::1/128"]) {
    assert.equal(contains(ip), false, ip);
  }
});

test("rejects an empty or partially malformed snapshot, including catch-all networks", () => {
  for (const data of [null, {}, { prefixes: [] }, { prefixes: "bad" }]) assert.throws(() => compileRanges(data));
  for (const entry of [null, {}, { ipv4Prefix: 123 }, { ipv4Prefix: "0.0.0.0/0" }, { ipv6Prefix: "::/0" },
    { ipv4Prefix: "192.0.2.0/33" }, { ipv6Prefix: "2001:db8::/129" }, { ipv4Prefix: "192.0.2.1/24" },
    { ipv4Prefix: "2001:db8::/32" }, { ipv6Prefix: "192.0.2.0/24" }, { ipv4Prefix: "bad/5" },
    { ipv4Prefix: "192.0.2.0/24", ipv6Prefix: "2001:db8::/32" }]) {
    assert.throws(() => compileRanges({ prefixes: [{ ipv4Prefix: "192.0.2.0/24" }, entry] }));
  }
});
