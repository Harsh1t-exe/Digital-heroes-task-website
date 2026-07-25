# Page Pulse - Production URL Audit Service & Scaled Architecture

A high-performance, resilient URL auditing microservice and scalable system design built for the **Digital Heroes Training Task**.

---

## 🚀 Live App & Production API

- **Live Deployed Application**: [Page Pulse Live App](https://ais-dev-j4ydg53ywabhpuukzpbhlj-394709758587.asia-southeast1.run.app)
- **API Base URL**: `https://ais-dev-j4ydg53ywabhpuukzpbhlj-394709758587.asia-southeast1.run.app/api/v1`

---

## 🛠️ TASK A - Production-grade Page Pulse Service

### Key Features & Resilience Capabilities
1. **Input Validation & SSRF Protection**:
   - URL parsing, protocol auto-normalizing (`https://`).
   - SSRF defense preventing audits against loopback, localhost, and private subnets (`127.0.0.1`, `10.0.0.0/8`, `192.168.0.0/16`, `172.16.0.0/12`).
2. **Request Timeouts & Concurrency Control**:
   - `AbortController` cancellation signal attached to every outbound request (configurable 1s - 30s timeout).
   - Active concurrency limit guarding the server from resource exhaustion during request bursts.
3. **Caching Layer**:
   - In-memory cache with configurable TTL window (default 300s).
   - Returns `X-Cache: HIT` / `X-Cache: MISS` / `X-Cache: BYPASS` headers and `X-Cache-TTL` remaining seconds.
4. **Rate Limiting & Tracking**:
   - Per-client IP rate limiting (30 requests/minute).
   - Standard headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
5. **Structured Error Responses (RFC 7807)**:
   - Consistent JSON problem details containing `type`, `title`, `status`, `detail`, `code`, `timestamp`, and `requestId`.
6. **Structured Logging with Request Correlation IDs**:
   - Propagates/generates `X-Request-ID` across every log and response.
   - Ring-buffer system logger accessible via `/api/v1/logs`.

---

## 📑 API Contract

### 1. Perform URL Audit
- **Endpoint**: `POST /api/v1/audit`
- **Headers**:
  - `Content-Type: application/json`
  - `X-Request-ID: <optional-client-request-id>`
- **Request Body**:
```json
{
  "url": "https://example.com",
  "timeoutMs": 8000,
  "bypassCache": false,
  "checkLinks": true
}
```
- **Response Headers**:
  - `X-Request-ID: req_a1b2c3d4`
  - `X-Cache: MISS`
  - `X-RateLimit-Limit: 30`
  - `X-RateLimit-Remaining: 29`
  - `X-RateLimit-Reset: 60`
- **Response Body (200 OK)**:
```json
{
  "id": "e8a9f0b1",
  "requestId": "req_a1b2c3d4",
  "url": "https://example.com",
  "finalUrl": "https://example.com/",
  "statusCode": 200,
  "statusText": "OK",
  "timestamp": "2026-07-25T02:23:00.000Z",
  "cached": false,
  "scores": {
    "overall": 92,
    "performance": 95,
    "seo": 90,
    "security": 90,
    "accessibility": 95
  },
  "timings": {
    "dnsMs": 15,
    "connectMs": 25,
    "ttfbMs": 110,
    "downloadMs": 30,
    "totalMs": 180
  },
  "security": {
    "isHttps": true,
    "hsts": true,
    "csp": true,
    "frameOptions": true,
    "contentTypeOptions": true,
    "certValid": true,
    "securityScore": 90,
    "issues": []
  },
  "seo": {
    "title": "Example Domain",
    "metaDescription": "Example Domain for documentation",
    "canonical": "https://example.com/",
    "h1Count": 1,
    "altImagesRatio": 100,
    "ogTagsCount": 2,
    "viewportPresent": true,
    "seoScore": 90,
    "issues": []
  },
  "performance": {
    "contentLengthBytes": 1256,
    "gzipEnabled": true,
    "domNodeEstimate": 18,
    "imageCount": 0,
    "scriptCount": 0,
    "stylesheetCount": 1,
    "performanceScore": 95,
    "suggestions": []
  },
  "links": {
    "totalLinksFound": 1,
    "checkedLinks": [
      { "url": "https://www.iana.org/domains/example", "status": 200, "ok": true }
    ],
    "brokenLinkCount": 0
  },
  "responseHeaders": {
    "content-type": "text/html; charset=UTF-8",
    "cache-control": "max-age=604800"
  }
}
```

### 2. Error Response Format (RFC 7807)
Example HTTP 429 Rate Limit Exceeded:
```json
{
  "type": "https://pagepulse.dev/errors/rate-limit-exceeded",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Rate limit of 30 requests per minute exceeded. Retry in 45 seconds.",
  "code": "ERR_RATE_LIMIT_EXCEEDED",
  "timestamp": "2026-07-25T02:23:00.000Z",
  "requestId": "req_x9y8z7"
}
```

### 3. Additional Management Endpoints
- `GET /api/v1/health` - Service health status
- `GET /api/v1/metrics` - Live audit throughput, cache hit ratio, latency
- `GET /api/v1/logs` - Recent structured logs
- `POST /api/v1/cache/clear` - Flush in-memory audit cache
- `POST /api/v1/cache/config` - Update cache TTL window (`{ "windowSeconds": 600 }`)
- `GET /api/v1/test/run` - Execute automated test suite live

---

## 🧪 Running Tests & CI

### Run Tests Locally
```bash
npm test
```

### Automated GitHub Actions CI Pipeline
The repository includes a production CI pipeline at `.github/workflows/ci.yml` that runs on every `push` and `pull_request`:
1. Matrix test across Node.js 18.x, 20.x, and 22.x.
2. Code linting & type checking (`npm run lint`).
3. Automated test suite execution (`npm test`).
4. Production bundle compilation (`npm run build`).

---

## 🏗️ TASK B - System Design for Scale (10,000 audits/day)

See the full system architecture documentation in [`TASK_B_ARCHITECTURE.md`](./TASK_B_ARCHITECTURE.md) or explore the interactive visual architecture diagram in the web application dashboard.

---

## 🏷️ Credit Line
Built for Digital Heroes Training Task — [digitalheroesco.com](https://digitalheroesco.com)
