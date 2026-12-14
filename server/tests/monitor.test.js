const request = require('supertest');
const dns = require('dns');
const https = require('https');
const net = require('net');
const { EventEmitter } = require('events');
const app = require('../app');
const {
  validateUrlSyntax,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  assertHostResolvesPublicly,
} = require('../utils/urlValidator');
const { classifyHealth, checkEndpointHealth } = require('../services/monitorService');

function stubHttpsResponse(statusCode = 200, lookupOptions = { all: true }) {
  return jest.spyOn(https, 'request').mockImplementation((options, onResponse) => {
    const req = new EventEmitter();
    req.end = () => {
      options.lookup(options.hostname, lookupOptions, (err, addresses, family) => {
        if (err) {
          req.emit('error', err);
          return;
        }
        const requestedFamily = lookupOptions.family === 'IPv4' ? 4
          : lookupOptions.family === 'IPv6' ? 6
            : lookupOptions.family;
        const invalidResult = lookupOptions.all
          ? !Array.isArray(addresses)
          : typeof addresses !== 'string' || family !== net.isIP(addresses) || family !== requestedFamily;
        if (invalidResult) {
          const error = new Error('DNS lookup did not return an address list');
          error.code = 'ERR_INVALID_IP_ADDRESS';
          req.emit('error', error);
          return;
        }
        const res = new EventEmitter();
        res.statusCode = statusCode;
        res.headers = {};
        res.resume = () => {};
        onResponse(res);
        process.nextTick(() => res.emit('end'));
      });
    };
    req.destroy = (error) => req.emit('error', error);
    return req;
  });
}

describe('API health route', () => {
  test('GET /api/health returns an operational status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.timestamp).toBeDefined();
  });
});

describe('SSRF URL validation', () => {
  test.each([
    'http://127.0.0.1/health',
    'http://10.0.0.1/health',
    'http://localhost/health',
    'file:///etc/passwd',
  ])('blocks unsafe URL %s', (url) => {
    expect(validateUrlSyntax(url).ok).toBe(false);
  });

  test('allows public HTTP and HTTPS URLs', () => {
    expect(validateUrlSyntax('https://example.com/health').ok).toBe(true);
    expect(validateUrlSyntax('http://example.com').ok).toBe(true);
  });

  test('detects reserved IPv4 and IPv6 addresses', () => {
    expect(isPrivateOrReservedIPv4('192.168.1.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('8.8.8.8')).toBe(false);
    expect(isPrivateOrReservedIPv6('::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('fd00::1')).toBe(true);
  });

  test('accepts public IPv4 and IPv6 literals', async () => {
    expect((await assertHostResolvesPublicly('8.8.8.8')).ok).toBe(true);
    expect((await assertHostResolvesPublicly('2001:4860:4860::8888')).ok).toBe(true);
    expect(isPrivateOrReservedIPv6('::ffff:8.8.8.8')).toBe(false);
    expect(validateUrlSyntax('https://[2001:4860:4860::8888]/health').ok).toBe(true);
  });

  test.each([
    '127.0.0.1',
    '10.0.0.1',
    '169.254.1.1',
    '::1',
    'fe80::1',
    'fd00::1',
    '0:0:0:0:0:0:0:0',
    '0:0:0:0:0:0:0:1',
    '::ffff:7f00:1',
    '::ffff:192.168.1.1',
    'fec0::1',
  ])('blocks private or link-local IP %s', async (ip) => {
    expect((await assertHostResolvesPublicly(ip)).ok).toBe(false);
  });
});

describe('DNS resolution and connection-time SSRF checks', () => {
  afterEach(() => jest.restoreAllMocks());

  test('resolves a hostname and accepts public IPv4 and IPv6 results', async () => {
    const ipv4 = ['8.8.8.8'];
    const ipv6 = ['2001:4860:4860::8888'];
    const resolve4 = jest.spyOn(dns.promises, 'resolve4').mockResolvedValue(ipv4);
    const resolve6 = jest.spyOn(dns.promises, 'resolve6').mockResolvedValue(ipv6);
    const lookup = jest.spyOn(dns, 'lookup').mockImplementation((_host, _options, callback) => {
      callback(null, [
        { address: ipv4[0], family: 4 },
        { address: ipv6[0], family: 6 },
      ]);
    });
    const httpsRequest = stubHttpsResponse();

    const result = await checkEndpointHealth({
      url: 'https://public.example.test/posts/1',
      method: 'GET',
      expectedStatusCode: 200,
    });

    expect(resolve4).toHaveBeenCalledWith('public.example.test');
    expect(resolve6).toHaveBeenCalledWith('public.example.test');
    expect(lookup).toHaveBeenCalled();
    expect(httpsRequest).toHaveBeenCalled();
    expect(result).toMatchObject({ statusCode: 200, isHealthy: true, errorMessage: null });
  });

  test.each([
    [4, 4],
    [6, 6],
    ['IPv4', 4],
    ['IPv6', 6],
  ])('supports a requested DNS family %s', async (requestedFamily, expectedFamily) => {
    jest.spyOn(dns.promises, 'resolve4').mockResolvedValue(['8.8.8.8']);
    jest.spyOn(dns.promises, 'resolve6').mockResolvedValue(['2001:4860:4860::8888']);
    jest.spyOn(dns, 'lookup').mockImplementation((_host, _options, callback) => {
      callback(null, [
        { address: '8.8.8.8', family: 4 },
        { address: '2001:4860:4860::8888', family: 6 },
      ]);
    });
    const httpsRequest = stubHttpsResponse(200, { family: requestedFamily });

    const result = await checkEndpointHealth({
      url: 'https://family.example.test/health',
      method: 'GET',
      expectedStatusCode: 200,
    });

    expect(httpsRequest).toHaveBeenCalled();
    expect(result).toMatchObject({ statusCode: 200, isHealthy: true, errorMessage: null });
  });

  test('blocks a hostname if any resolved address is private', async () => {
    jest.spyOn(dns.promises, 'resolve4').mockResolvedValue(['8.8.8.8', '10.0.0.8']);
    jest.spyOn(dns.promises, 'resolve6').mockResolvedValue([]);
    const httpsRequest = jest.spyOn(https, 'request');

    const result = await checkEndpointHealth({
      url: 'https://mixed.example.test/health',
      method: 'GET',
    });

    expect(result.errorMessage).toContain('private or reserved');
    expect(httpsRequest).not.toHaveBeenCalled();
  });

  test('blocks a private address returned by the connection-time lookup', async () => {
    jest.spyOn(dns.promises, 'resolve4').mockResolvedValue(['8.8.8.8']);
    jest.spyOn(dns.promises, 'resolve6').mockResolvedValue([]);
    jest.spyOn(dns, 'lookup').mockImplementation((_host, _options, callback) => {
      callback(null, [
        { address: '8.8.8.8', family: 4 },
        { address: '192.168.1.10', family: 4 },
      ]);
    });
    stubHttpsResponse();

    const result = await checkEndpointHealth({
      url: 'https://rebinding.example.test/health',
      method: 'GET',
    });

    expect(result.errorMessage).toContain('private or reserved');
    expect(result.statusCode).toBeNull();
  });
});

describe('Health classification', () => {
  test('uses exact expected status when configured', () => {
    expect(classifyHealth(200, 200)).toBe(true);
    expect(classifyHealth(204, 200)).toBe(false);
  });

  test('uses any 2xx status when no expected status is configured', () => {
    expect(classifyHealth(200, null)).toBe(true);
    expect(classifyHealth(299, null)).toBe(true);
    expect(classifyHealth(300, null)).toBe(false);
    expect(classifyHealth(null, null)).toBe(false);
  });
});
