const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const {
  validateUrlSyntax,
  assertHostResolvesPublicly,
  isPrivateOrReservedIP,
} = require('../utils/urlValidator');
const config = require('../config/env');

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Health classification:
 * - If an expected status code is configured, success = exact match.
 * - Otherwise, any HTTP 2xx response is healthy.
 * Timeouts / network failures never reach here with a status code.
 */
function classifyHealth(statusCode, expectedStatusCode) {
  if (statusCode == null) return false;
  if (expectedStatusCode != null) return statusCode === expectedStatusCode;
  return statusCode >= 200 && statusCode < 300;
}

/**
 * DNS lookup used at connection time. Every resolved address is checked,
 * which closes the DNS-rebinding gap between the pre-check and connect.
 */
function makeSecureLookup(allowPrivateTargets) {
  return function secureLookup(hostname, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    options = options || {};
    const host = hostname.replace(/^\[|\]$/g, '');
    dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
      if (err) return callback(err);
      const list = (Array.isArray(addresses) ? addresses : [addresses]).map((entry) => {
        if (typeof entry === 'string') {
          return { address: entry, family: net.isIP(entry) };
        }
        return entry;
      });
      if (list.length === 0) {
        const e = new Error(`DNS resolution failed for ${host}`);
        e.code = 'ENOTFOUND';
        return callback(e);
      }
      if (list.some((entry) => !entry || net.isIP(entry.address) !== entry.family)) {
        const e = new TypeError(`Invalid IP address returned for ${host}`);
        e.code = 'ERR_INVALID_IP_ADDRESS';
        return callback(e);
      }
      if (!allowPrivateTargets) {
        for (const entry of list) {
          if (isPrivateOrReservedIP(entry.address)) {
            const e = new Error('Target resolves to a private or reserved address');
            e.code = 'SSRF_BLOCKED';
            return callback(e);
          }
        }
      }
      const requestedFamily = options.family === 'IPv4' ? 4
        : options.family === 'IPv6' ? 6
          : options.family;
      const matchingFamily = requestedFamily
        ? list.filter((entry) => entry.family === requestedFamily)
        : list;
      if (matchingFamily.length === 0) {
        const e = new Error(`DNS resolution returned no IPv${requestedFamily} address for ${host}`);
        e.code = 'ENOTFOUND';
        return callback(e);
      }
      if (options.all) return callback(null, matchingFamily);
      const first = matchingFamily[0];
      return callback(null, first.address, first.family);
    });
  };
}

/** Single HTTP(S) requesthop. Resolves with { statusCode, headers }. */
function requestOnce(urlObj, method, timeoutSignal, allowPrivateTargets) {
  return new Promise((resolve, reject) => {
    const lib = urlObj.protocol === 'https:' ? https : http;
    const host = urlObj.hostname.replace(/^\[|\]$/g, '');
    const req = lib.request(
      {
        protocol: urlObj.protocol,
        hostname: host,
        port: urlObj.port || undefined,
        path: `${urlObj.pathname || '/'}${urlObj.search || ''}`,
        method,
        lookup: makeSecureLookup(allowPrivateTargets),
        headers: {
          'User-Agent': 'API-Sentinel-Monitor/1.0',
          Accept: '*/*',
        },
      },
      (res) => {
        const result = { statusCode: res.statusCode, headers: res.headers };
        res.resume(); // drain so the socket can close
        res.on('end', () => resolve(result));
        res.on('error', () => resolve(result));
        // We only need headers/status; resolve promptly if body stalls.
        setTimeout(() => resolve(result), 250).unref?.();
      }
    );
    req.on('error', reject);
    if (timeoutSignal) {
      if (timeoutSignal.aborted) {
        req.destroy(new Error('Request timed out'));
      } else {
        timeoutSignal.addEventListener('abort', () => {
          req.destroy(new Error('Request timed out'));
        }, { once: true });
      }
    }
    req.end();
  });
}

/**
 * Perform a health check against an endpoint.
 *
 * - Safe methods: GET probes are always allowed. POST/PUT/PATCH/DELETE are
 *   only sent when the endpoint explicitly opts in via `allowWriteMethod`;
 *   otherwise the probe falls back to GET so monitoring never mutates the
 *   target service. No credentials or request body are ever sent.
 * - SSRF: URL syntax, DNS resolution and every redirect hop are validated
 *   against private/reserved ranges (IPv4 + IPv6), and the connection-time
 *   lookup re-validates resolved addresses.
 *
 * options.allowPrivateTargets exists ONLY for automated tests against a
 * local test server; production controllers never set it.
 *
 * Returns { statusCode, responseTime, isHealthy, errorMessage }.
 */
async function checkEndpointHealth(endpoint, options = {}) {
  const timeoutMs = options.timeoutMs ?? config.monitorTimeoutMs;
  const maxRedirects = options.maxRedirects ?? config.monitorMaxRedirects;
  const allowPrivateTargets = options.allowPrivateTargets === true;
  const start = Date.now();
  const elapsed = () => Date.now() - start;

  const finish = (overrides = {}) => ({
    statusCode: overrides.statusCode ?? null,
    responseTime: elapsed(),
    isHealthy: overrides.isHealthy ?? false,
    errorMessage: overrides.errorMessage ?? null,
  });

  // Effective method with safe-by-default handling for write methods.
  const configuredMethod = (endpoint.method || 'GET').toUpperCase();
  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(configuredMethod);
  const effectiveMethod = isWrite && !endpoint.allowWriteMethod ? 'GET' : configuredMethod;

  let current = validateUrlSyntax(endpoint.url);
  if (!current.ok) return finish({ errorMessage: `Blocked target: ${current.reason}` });

  if (!allowPrivateTargets) {
    const resolved = await assertHostResolvesPublicly(current.url.hostname);
    if (!resolved.ok) return finish({ errorMessage: `Blocked target: ${resolved.reason}` });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let timedOut = false;
  controller.signal.addEventListener('abort', () => { timedOut = true; }, { once: true });

  try {
    let redirects = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const res = await requestOnce(current.url, effectiveMethod, controller.signal, allowPrivateTargets);
      const isRedirect = REDIRECT_STATUSES.has(res.statusCode) && res.headers.location;
      if (!isRedirect) {
        const isHealthy = classifyHealth(res.statusCode, endpoint.expectedStatusCode);
        return finish({
          statusCode: res.statusCode,
          isHealthy,
          errorMessage: isHealthy ? null : 'Unexpected response status',
        });
      }
      redirects += 1;
      if (redirects > maxRedirects) {
        return finish({ statusCode: res.statusCode, errorMessage: 'Too many redirects' });
      }
      // Revalidate EVERY redirect destination (SSRF + DNS).
      let nextUrl;
      try {
        nextUrl = new URL(res.headers.location, current.url);
      } catch {
        return finish({ statusCode: res.statusCode, errorMessage: 'Invalid redirect location' });
      }
      const check = validateUrlSyntax(nextUrl.toString());
      if (!check.ok) return finish({ statusCode: res.statusCode, errorMessage: `Blocked redirect: ${check.reason}` });
      if (!allowPrivateTargets) {
        const resolved = await assertHostResolvesPublicly(check.url.hostname);
        if (!resolved.ok) return finish({ statusCode: res.statusCode, errorMessage: `Blocked redirect: ${resolved.reason}` });
      }
      current = check;
    }
  } catch (err) {
    if (timedOut || err.message === 'Request timed out') {
      return finish({ errorMessage: `Request timed out after ${timeoutMs}ms` });
    }
    if (err.code === 'SSRF_BLOCKED') {
      return finish({ errorMessage: 'Blocked target: target resolves to a private or reserved address' });
    }
    const detail = err.code ? `${err.code}` : 'network error';
    return finish({ errorMessage: `Network error (${detail})` });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { checkEndpointHealth, classifyHealth };
