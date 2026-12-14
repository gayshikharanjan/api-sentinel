const net = require('net');

/**
 * Is an IPv4 address in a private / loopback / link-local / reserved range?
 * Covers RFC1918, loopback, 0.0.0.0/8, link-local 169.254/16, CGNAT
 * 100.64/10, documentation TEST-NETs, benchmarking 198.18/15,
 * multicast 224/4 and reserved 240/4.
 */
function isPrivateOrReservedIPv4(ip) {
  if (!net.isIPv4(ip)) return false;
  const [a, b] = ip.split('.').map(Number);
  if (a === 10) return true;                                    // 10/8 private
  if (a === 0) return true;                                     // 0/8 "this host"
  if (a === 127) return true;                                   // loopback
  if (a === 169 && b === 254) return true;                      // link-local
  if (a === 172 && b >= 16 && b <= 31) return true;             // 172.16/12 private
  if (a === 192 && b === 168) return true;                      // 192.168/16 private
  if (a === 192 && b === 0 && ip.split('.')[2] === '0') return true; // 192.0.0/24
  if (a === 192 && b === 0 && ip.split('.')[2] === '2') return true; // 192.0.2/24 TEST-NET-1
  if (a === 198 && b === 51 && ip.split('.')[2] === '100') return true; // TEST-NET-2
  if (a === 203 && b === 0 && ip.split('.')[2] === '113') return true;  // TEST-NET-3
  if (a === 198 && (b === 18 || b === 19)) return true;         // 198.18/15 benchmarking
  if (a === 100 && b >= 64 && b <= 127) return true;            // 100.64/10 CGNAT
  if (a >= 224) return true;                                    // multicast + reserved
  if (a === 255 && b === 255) return true;                      // broadcast
  return false;
}

/**
 * Is an IPv6 address loopback / unspecified / unique-local / link-local /
 * documentation / multicast?
 */
function isPrivateOrReservedIPv6(ip) {
  if (!net.isIPv6(ip)) return false;
  const groups = expandIPv6(ip).split(':');
  const first = parseInt(groups[0], 16);
  const second = parseInt(groups[1], 16);
  const third = parseInt(groups[2], 16);

  if (groups.every((group) => group === '0000')) return true;
  if (groups.slice(0, 7).every((group) => group === '0000') && groups[7] === '0001') return true;

  if (groups.slice(0, 5).every((group) => group === '0000') && groups[5] === 'ffff') {
    const high = parseInt(groups[6], 16);
    const low = parseInt(groups[7], 16);
    const ipv4 = `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
    return isPrivateOrReservedIPv4(ipv4);
  }
  if (groups.slice(0, 6).every((group) => group === '0000')) return true;
  if ((first & 0xffc0) === 0xfe80) return true;                 // fe80::/10 link-local
  if ((first & 0xfe00) === 0xfc00) return true;                 // fc00::/7 unique local
  if ((first & 0xff00) === 0xff00) return true;                 // multicast
  if ((first & 0xffc0) === 0xfec0) return true;                 // fec0::/10 site-local
  if (first === 0x2001 && second === 0x0db8) return true;       // documentation
  if (first === 0x2001 && second === 0x0002 && third === 0x0000) return true; // benchmarking
  if (first === 0x2001 && ((second & 0xfff0) === 0x0010 || (second & 0xfff0) === 0x0020)) return true; // ORCHID
  return false;
}

function expandIPv6(ip) {
  let addr = ip.toLowerCase();
  const lastColon = addr.lastIndexOf(':');
  const ipv4Tail = addr.slice(lastColon + 1);
  if (net.isIPv4(ipv4Tail)) {
    const [a, b, c, d] = ipv4Tail.split('.').map(Number);
    const high = ((a << 8) | b).toString(16);
    const low = ((c << 8) | d).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${high}:${low}`;
  }
  const hasCompression = addr.includes('::');
  let parts = addr.split('::');
  let head = parts[0] ? parts[0].split(':').filter(Boolean) : [];
  let tail = hasCompression && parts[1] ? parts[1].split(':').filter(Boolean) : [];
  const fill = hasCompression ? 8 - head.length - tail.length : 0;
  if (fill < 0 || (!hasCompression && head.length !== 8)) return addr;
  const full = [...head, ...Array(fill).fill('0'), ...tail].map((p) => p.padStart(4, '0'));
  return full.join(':');
}

function isPrivateOrReservedIP(host) {
  if (net.isIPv4(host)) return isPrivateOrReservedIPv4(host);
  if (net.isIPv6(host)) return isPrivateOrReservedIPv6(host);
  return false;
}

/**
 * Validate a URL for outward HTTP requests (SSRF guard).
 * - only http/https
 * - no embedded credentials
 * - literal IP hostnames must not be private/reserved
 * - standard hostnames ("localhost" etc.) rejected
 * Returns { ok, reason } — DNS resolution happens in the caller, which
 * owns the resolve step (see monitorService) and must re-check every address.
 */
function validateUrlSyntax(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, reason: 'URL is required' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'Invalid URL' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'URL must use http:// or https://' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URLs with embedded credentials are not allowed' };
  }
  if (!parsed.hostname) {
    return { ok: false, reason: 'URL must include a hostname' };
  }
  // Strip brackets from IPv6 hosts (URL parser keeps them for hostname)
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.localhost') || lower.endsWith('.local') ||
      lower.endsWith('.internal') || lower.endsWith('.intranet') || lower.endsWith('.home') ||
      lower.endsWith('.corp')) {
    return { ok: false, reason: 'Local / internal hostnames are not allowed' };
  }
  if (isPrivateOrReservedIP(host)) {
    return { ok: false, reason: 'Target resolves to a private or reserved address' };
  }
  return { ok: true, url: parsed };
}

/**
 * Resolve a hostname and ensure NONE of the returned addresses is
 * private/reserved. Returns { ok, addresses, reason }.
 */
async function assertHostResolvesPublicly(hostname) {
  const host = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    return isPrivateOrReservedIP(host)
      ? { ok: false, reason: `Address ${host} is private or reserved` }
      : { ok: true, addresses: [host] };
  }
  let addresses = [];
  try {
    const dns = require('dns').promises;
    const [v4, v6] = await Promise.allSettled([
      dns.resolve4(host),
      dns.resolve6(host),
    ]);
    if (v4.status === 'fulfilled') addresses = addresses.concat(v4.value);
    if (v6.status === 'fulfilled') addresses = addresses.concat(v6.value);
  } catch {
    return { ok: false, reason: `DNS resolution failed for ${host}` };
  }
  if (addresses.length === 0) {
    return { ok: false, reason: `DNS resolution failed for ${host}` };
  }
  for (const addr of addresses) {
    if (isPrivateOrReservedIP(addr)) {
      return { ok: false, reason: `Host ${host} resolves to a private or reserved address (${addr})` };
    }
  }
  return { ok: true, addresses };
}

module.exports = {
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  isPrivateOrReservedIP,
  expandIPv6,
  validateUrlSyntax,
  assertHostResolvesPublicly,
};
