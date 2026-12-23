// The user agent identifies a candidate only. Verify the connecting address separately.
export function crawlerKind(ua) {
  if (typeof ua !== "string") return null;
  const bot = /(?:^|[\s(;])Googlebot(?:\/\d+(?:\.\d+)*)?(?=$|[\s);])/i.test(ua);
  const inspection = /(?:^|[\s(;])Google-InspectionTool(?:\/\d+(?:\.\d+)*)?(?=$|[\s);])/i.test(ua);
  if (bot === inspection) return null;
  return inspection ? "inspection" : "googlebot";
}

function address(value) {
  if (typeof value !== "string" || !value || value.length > 45) return null;
  if (!value.includes(":")) {
    // The URL parser also accepts shorthand IPv4 and octal. Accept dotted decimal only.
    const octets = value.split(".");
    if (octets.length !== 4 || octets.some((v) => !/^(?:0|[1-9]\d{0,2})$/.test(v) || Number(v) > 255)) return null;
    return { bits: 32, number: octets.reduce((n, v) => (n << 8n) | BigInt(v), 0n) };
  }
  if (!/^[0-9a-f:.]+$/i.test(value)) return null;
  let host;
  try {
    // WHATWG URL validates IPv6 and normalizes any embedded dotted-decimal tail.
    host = new URL(`https://[${value}]/`).hostname.slice(1, -1);
  } catch {
    return null;
  }
  const [head, tail] = host.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const words = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return { bits: 128, number: words.reduce((n, v) => (n << 16n) | BigInt(`0x${v}`), 0n) };
}

// Compile once per refresh of Google's common-crawlers.json. Reject a bad snapshot
// as a whole so the caller can retain the previously validated one.
export function compileRanges(json) {
  if (!Array.isArray(json?.prefixes) || !json.prefixes.length) throw new Error("Missing crawler prefixes");
  const groups = { 32: new Map(), 128: new Map() };
  for (const row of json.prefixes) {
    const v4 = Object.hasOwn(row ?? {}, "ipv4Prefix");
    const v6 = Object.hasOwn(row ?? {}, "ipv6Prefix");
    if (v4 === v6) throw new Error("Expected one crawler prefix per entry");
    const cidr = v4 ? row.ipv4Prefix : row.ipv6Prefix;
    const match = typeof cidr === "string" && /^([^/]+)\/([1-9]\d{0,2})$/.exec(cidr);
    if (!match) throw new Error("Invalid crawler CIDR");
    const ip = address(match[1]);
    const length = Number(match[2]);
    if (!ip || ip.bits !== (v4 ? 32 : 128) || length > ip.bits) throw new Error("Invalid crawler network");
    const shift = BigInt(ip.bits - length);
    const network = ip.number >> shift;
    if ((network << shift) !== ip.number) throw new Error("Nonzero host bits in crawler prefix");
    const byShift = groups[ip.bits];
    if (!byShift.has(shift)) byShift.set(shift, new Set());
    byShift.get(shift).add(network);
  }

  return (ip) => {
    const parsed = address(ip);
    if (!parsed) return false;
    for (const [shift, networks] of groups[parsed.bits]) {
      if (networks.has(parsed.number >> shift)) return true;
    }
    return false;
  };
}
