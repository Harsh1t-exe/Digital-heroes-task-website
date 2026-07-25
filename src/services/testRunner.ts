import { auditEngine } from './auditEngine';
import { TestCaseResult, TestSuiteRunResult } from '../types';

export async function executeFullTestSuite(): Promise<TestSuiteRunResult> {
  const startSuiteTime = Date.now();
  const results: TestCaseResult[] = [];

  async function runCase(
    id: string,
    name: string,
    category: TestCaseResult['category'],
    fn: () => Promise<void>
  ) {
    const start = Date.now();
    try {
      await fn();
      results.push({
        id,
        name,
        category,
        passed: true,
        durationMs: Date.now() - start,
        message: 'Assertion passed successfully.'
      });
    } catch (err: any) {
      results.push({
        id,
        name,
        category,
        passed: false,
        durationMs: Date.now() - start,
        message: err.message || String(err),
        actual: err.actual,
        expected: err.expected
      });
    }
  }

  // 1. Validation Suite
  await runCase(
    'TC-VAL-01',
    'Input Validation: Reject missing or empty URL',
    'Validation',
    async () => {
      const check = auditEngine.validateAndNormalizeUrl('');
      if (check.valid) throw new Error('Expected invalid status for empty URL string.');
    }
  );

  await runCase(
    'TC-VAL-02',
    'Input Validation: Protocol Auto-Prepending',
    'Validation',
    async () => {
      const check = auditEngine.validateAndNormalizeUrl('google.com');
      if (!check.valid || check.normalizedUrl !== 'https://google.com/') {
        throw new Error(`Normalization failed. Expected https://google.com/, got ${check.normalizedUrl}`);
      }
    }
  );

  await runCase(
    'TC-VAL-03',
    'SSRF Protection: Block internal loopback addresses',
    'Validation',
    async () => {
      const check = auditEngine.validateAndNormalizeUrl('http://127.0.0.1:8080/internal');
      if (check.valid) throw new Error('SSRF check failed. Should block 127.0.0.1');
    }
  );

  // 2. Caching & Fresh Fetch Suite
  await runCase(
    'TC-CACHE-01',
    'Caching: Verify Cache Miss on initial request & Cache Hit on repeat',
    'Caching',
    async () => {
      const testUrl = 'https://example.com';
      const r1 = await auditEngine.performAudit({ url: testUrl }, 'suite-req-1', '10.0.0.1');
      if (r1.cached) throw new Error('First fetch should be Cache MISS');

      const r2 = await auditEngine.performAudit({ url: testUrl }, 'suite-req-2', '10.0.0.1');
      if (!r2.cached) throw new Error('Second fetch of same URL within TTL window should be Cache HIT');
    }
  );

  await runCase(
    'TC-CACHE-02',
    'Caching: Cache Bypass option bypasses cache lookup',
    'Caching',
    async () => {
      const testUrl = 'https://example.com';
      const r = await auditEngine.performAudit(
        { url: testUrl, bypassCache: true },
        'suite-req-3',
        '10.0.0.1'
      );
      if (r.cached) throw new Error('Request with bypassCache=true returned cached result');
    }
  );

  // 3. Timeout Suite
  await runCase(
    'TC-TIME-01',
    'Request Timeout: Enforce request timeout window',
    'Timeout & Concurrency',
    async () => {
      const target = 'https://httpbin.org/delay/5';
      try {
        await auditEngine.performAudit(
          { url: target, timeoutMs: 300 },
          'suite-req-4',
          '10.0.0.2'
        );
        throw new Error('Expected 504 Gateway Timeout error, but request completed.');
      } catch (err: any) {
        if (err.code !== 'ERR_REQUEST_TIMEOUT' && err.status !== 504) {
          throw new Error(`Unexpected error format: ${err.code || err.status}`);
        }
      }
    }
  );

  // 4. Rate Limiting Suite
  await runCase(
    'TC-RATE-01',
    'Rate Limiting: Tracks per-client remaining quota',
    'Rate Limiting',
    async () => {
      const ip = '172.16.88.99';
      const status = auditEngine.checkRateLimit(ip);
      if (status.remaining >= status.limit) {
        throw new Error('Rate limit remaining quota did not decrement');
      }
    }
  );

  // 5. Error Format RFC 7807 Suite
  await runCase(
    'TC-ERR-01',
    'Structured Error Response: RFC 7807 Compliance',
    'Error Handling',
    async () => {
      try {
        await auditEngine.performAudit(
          { url: 'http://nonexistent-domain-xyz-987.com' },
          'suite-req-5',
          '10.0.0.3'
        );
        throw new Error('Expected DNS/Network failure exception');
      } catch (err: any) {
        if (!err.type || !err.title || !err.status || !err.requestId || !err.code) {
          throw new Error('Error object is missing required RFC 7807 standard fields');
        }
      }
    }
  );

  const passedCount = results.filter(r => r.passed).length;
  const failedCount = results.length - passedCount;

  return {
    passedCount,
    failedCount,
    totalCount: results.length,
    totalDurationMs: Date.now() - startSuiteTime,
    results,
    executedAt: new Date().toISOString()
  };
}
