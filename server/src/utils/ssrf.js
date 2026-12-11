const dns = require('dns');
const net = require('net');
const { env } = require('../config/env');
const AppError = require('./AppError');

/**
 * Converts a dotted IPv4 address string to an unsigned 32-bit integer.
 * @param {string} ip
 * @returns {number|null}
 */
function ipv4ToInt(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    result = ((result << 8) | num) >>> 0;
  }
  return result;
}

/**
 * Checks whether an IPv4 integer falls within a CIDR range.
 * @param {number} ipInt
 * @param {string} baseIp
 * @param {number} prefixLen
 * @returns {boolean}
 */
function inIpv4Cidr(ipInt, baseIp, prefixLen) {
  const baseInt = ipv4ToInt(baseIp);
  if (baseInt === null) return false;
  const mask = prefixLen === 0 ? 0 : (0xffffffff << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/**
 * Returns true if an IPv4 address is private, loopback, link-local, or reserved.
 * @param {string} ip
 * @returns {boolean}
 */
function isBlockedIpv4(ip) {
  const ipInt = ipv4ToInt(ip);
  if (ipInt === null) return true;

  const blockedCidrs = [
    ['0.0.0.0', 8],       // Current / unspecified network
    ['10.0.0.0', 8],      // RFC 1918 private
    ['100.64.0.0', 10],   // Shared / CGNAT
    ['127.0.0.0', 8],     // Loopback
    ['169.254.0.0', 16],  // Link-local & cloud metadata (169.254.169.254)
    ['172.16.0.0', 12],   // RFC 1918 private
    ['192.0.0.0', 24],    // IETF protocol assignments
    ['192.168.0.0', 16],  // RFC 1918 private
    ['198.18.0.0', 15],   // Benchmark testing
    ['224.0.0.0', 4],     // Multicast
    ['240.0.0.0', 4]      // Reserved / broadcast
  ];

  return blockedCidrs.some(([base, prefix]) => inIpv4Cidr(ipInt, base, prefix));
}

/**
 * Expands an IPv6 address into 8 16-bit integer groups.
 * @param {string} ip
 * @returns {number[]|null}
 */
function parseIpv6Groups(ip) {
  const withoutZone = ip.split('%')[0].toLowerCase();
  const halves = withoutZone.split('::');
  if (halves.length > 2) return null;

  const parsePart = (part) => {
    if (!part) return [];
    const tokens = part.split(':');
    const groups = [];
    for (const token of tokens) {
      if (token.includes('.')) {
        const ipv4Int = ipv4ToInt(token);
        if (ipv4Int === null) return null;
        groups.push((ipv4Int >>> 16) & 0xffff);
        groups.push(ipv4Int & 0xffff);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        groups.push(parseInt(token, 16));
      }
    }
    return groups;
  };

  const left = parsePart(halves[0]);
  if (!left) return null;

  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }

  const right = parsePart(halves[1]);
  if (!right) return null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...new Array(missing).fill(0), ...right];
}

/**
 * Returns true if an IPv6 address is loopback, unique-local, link-local,
 * unspecified, multicast, or an IPv4-mapped blocked IPv4 address.
 * @param {string} ip
 * @returns {boolean}
 */
function isBlockedIpv6(ip) {
  const groups = parseIpv6Groups(ip);
  if (!groups) return true;

  const allZero = groups.every((g) => g === 0);
  if (allZero) return true; // ::

  const isLoopback = groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1;
  if (isLoopback) return true; // ::1

  // IPv4-mapped IPv6 ::ffff:0:0/96
  const isIpv4Mapped =
    groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff;
  if (isIpv4Mapped) {
    const mappedIpv4 = [
      (groups[6] >>> 8) & 0xff,
      groups[6] & 0xff,
      (groups[7] >>> 8) & 0xff,
      groups[7] & 0xff
    ].join('.');
    return isBlockedIpv4(mappedIpv4);
  }

  const first = groups[0];
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-local
  if ((first & 0xff00) === 0xff00) return true; // ff00::/8 Multicast

  return false;
}

/**
 * Returns true if an IPv4 or IPv6 address is private, loopback, link-local, or reserved.
 * @param {string} ip
 * @returns {boolean}
 */
function isBlockedIp(ip) {
  const ipType = net.isIP(ip);
  if (ipType === 4) return isBlockedIpv4(ip);
  if (ipType === 6) return isBlockedIpv6(ip);
  return true;
}

/**
 * Validates that a health check URL is safe against SSRF:
 * - Only http/https protocols are allowed
 * - Embedded credentials are rejected
 * - Unless `allowPrivate` is true, blocks localhost, private, loopback, and link-local IPs
 *   both for IP literals and for DNS-resolved hostnames.
 *
 * @param {string} rawUrl
 * @param {{ allowPrivate?: boolean, dnsLookup?: Function }} [options]
 * @returns {Promise<{ parsedUrl: URL, resolvedAddresses: string[] }>}
 */
async function validateHealthUrl(rawUrl, options = {}) {
  const allowPrivate =
    options.allowPrivate !== undefined ? options.allowPrivate : env.ALLOW_PRIVATE_TARGETS;
  const dnsLookup = options.dnsLookup || dns.promises.lookup;

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new AppError(400, 'INVALID_HEALTH_URL', 'Health URL must be a valid URL');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new AppError(
      400,
      'INVALID_HEALTH_URL',
      'Health URL must use http or https protocol'
    );
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new AppError(
      400,
      'INVALID_HEALTH_URL',
      'Health URL must not contain embedded credentials'
    );
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    throw new AppError(400, 'INVALID_HEALTH_URL', 'Health URL must include a hostname');
  }

  if (allowPrivate) {
    return { parsedUrl, resolvedAddresses: [] };
  }

  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    throw new AppError(
      400,
      'SSRF_BLOCKED',
      'Private, loopback, and link-local targets are not allowed'
    );
  }

  if (net.isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new AppError(
        400,
        'SSRF_BLOCKED',
        'Private, loopback, and link-local IP targets are not allowed'
      );
    }
    return { parsedUrl, resolvedAddresses: [hostname] };
  }

  let records;
  try {
    records = await dnsLookup(hostname, { all: true });
  } catch {
    throw new AppError(
      400,
      'INVALID_HEALTH_URL',
      `Could not resolve hostname "${hostname}"`
    );
  }

  const list = Array.isArray(records) ? records : [records];
  const addresses = list.map((r) => (typeof r === 'string' ? r : r.address)).filter(Boolean);

  if (addresses.length === 0) {
    throw new AppError(
      400,
      'INVALID_HEALTH_URL',
      `Hostname "${hostname}" did not resolve to any IP address`
    );
  }

  for (const address of addresses) {
    if (isBlockedIp(address)) {
      throw new AppError(
        400,
        'SSRF_BLOCKED',
        'Health URL resolves to a blocked private, loopback, or link-local address'
      );
    }
  }

  return { parsedUrl, resolvedAddresses: addresses };
}

module.exports = {
  validateHealthUrl,
  isBlockedIp,
  isBlockedIpv4,
  isBlockedIpv6
};
