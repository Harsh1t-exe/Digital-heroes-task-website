/**
 * Page Pulse Production URL Audit Service Test Suite
 * Tests input validation, request timeouts, rate limiting, caching, and error handling.
 */

import { auditEngine } from '../src/services/auditEngine';

async function runTests() {
  console.log('=== Page Pulse Automated Test Suite ===\n');
  let passed = 0;
  let failed = 0;

  async function assertTest(name: string, fn: () => Promise<void>) {
    const start = Date.now();
    try {
      await fn();
      const duration = Date.now() - start;
      console.log(`[PASS] ${name} (${duration}ms)`);
      passed++;
    } catch (err: any) {
      console.error(`[FAIL] ${name}: ${err.message || err}`);
      failed++;
    }
  }

  // 1. URL Validation Tests
  await assertTest('Validation: Rejects empty or non-string URLs', async () => {
    const res = auditEngine.validateAndNormalizeUrl('');
    if (res.valid) throw new Error('Expected invalid for empty string');
  });

  await assertTest('Validation: Prepends https:// to naked domains', async () => {
    const res = auditEngine.validateAndNormalizeUrl('example.com');
    if (!res.valid || res.normalizedUrl !== 'https://example.com/') {
      throw new Error(`Unexpected normalization: ${res.normalizedUrl}`);
    }
  });

  await assertTest('Validation: SSRF Protection blocks loopback IPs', async () => {
    const res = auditEngine.validateAndNormalizeUrl('http://127.0.0.1:8080/admin');
    if (res.valid) throw new Error('SSRF check failed to block 127.0.0.1');
  });

  // 2. Audit Execution & Caching Tests
  await assertTest('Audit & Caching: Performs fresh audit and serves subsequent from cache', async () => {
    const target = 'https://example.com';
    const reqId1 = 'test-req-1';

    // First audit (Cache MISS)
    const result1 = await auditEngine.performAudit({ url: target }, reqId1, '192.168.1.10');
    if (result1.cached) throw new Error('First request should be cache MISS');
    if (result1.statusCode !== 200) throw new Error(`Expected status 200, got ${result1.statusCode}`);

    // Second audit (Cache HIT)
    const reqId2 = 'test-req-2';
    const result2 = await auditEngine.performAudit({ url: target }, reqId2, '192.168.1.10');
    if (!result2.cached) throw new Error('Second request should be served from cache (Cache HIT)');
    if (result2.scores.overall === undefined) throw new Error('Missing score breakdown');
  });

  await assertTest('Audit & Caching: Bypasses cache when bypassCache option set', async () => {
    const target = 'https://example.com';
    const reqId = 'test-req-3';
    const result = await auditEngine.performAudit({ url: target, bypassCache: true }, reqId, '192.168.1.10');
    if (result.cached) throw new Error('Request with bypassCache should not return cached result');
  });

  // 3. Rate Limiting Tests
  await assertTest('Rate Limiting: Tracks client request counts', async () => {
    const ip = '10.200.0.50';
    const status1 = auditEngine.checkRateLimit(ip);
    if (status1.remaining >= status1.limit) throw new Error('Rate limit count did not increment');
  });

  // 4. Timeout Handling Test
  await assertTest('Timeout Handling: Correctly times out fast when limit exceeded', async () => {
    const target = 'https://httpbin.org/delay/10'; // Delayed response
    const reqId = 'test-req-timeout';
    try {
      await auditEngine.performAudit({ url: target, timeoutMs: 500 }, reqId, '192.168.1.20');
      throw new Error('Expected timeout exception');
    } catch (err: any) {
      if (err.code !== 'ERR_REQUEST_TIMEOUT' && err.status !== 504) {
        throw new Error(`Expected ERR_REQUEST_TIMEOUT, got ${err.code || err}`);
      }
    }
  });

  console.log(`\n=== Test Results: ${passed} Passed, ${failed} Failed ===`);
  if (failed > 0) process.exit(1);
}

runTests();
