# TASK B - Page Pulse System Design for Scale
**Requirements**: 10,000 audits/day, 500 concurrent request bursts, SLA < 1.5s (cached) / < 3.0s (fresh).

---

## 🏛️ 1. System Architecture & Components

```
                       [ Incoming Traffic ]
                                │
                        ┌───────▼───────┐
                        │ Edge CDN &    │ Cloudflare WAF / Rate Limiting
                        │ API Gateway   │ SSL Termination, DDoS Shield
                        └───────┬───────┘
                                │
                      ┌─────────▼─────────┐
                      │ Application Load  │ AWS ALB / GCP HTTPS LB
                      │ Balancer (ALB)    │ Health Checks, TLS Offloading
                      └─────────┬─────────┘
                                │
        ┌───────────────────────┴───────────────────────┐
        │                                               │
┌───────▼────────┐                            ┌─────────▼────────┐
│ API Service    │ Auto-scaled K8s Cluster    │ Redis Cache     │ Cluster Mode
│ Cluster (Node) │ (Stateless, 3-15 pods)     │ Cluster         │ Multi-AZ Replicas
└───────┬────────┘                            └─────────▲────────┘
        │                                               │
        │ Enqueue Async Jobs                            │ Cache Lookups
        ▼                                               │
┌────────────────┐                                      │
│ BullMQ / Redis │ Distributed Queue                    │
│ Job Stream     │ Topic Partitioning                   │
└───────┬────────┘                                      │
        │                                               │
        │ Pull Audit Tasks                              │
        ▼                                               │
┌────────────────┐                                      │
│ Headless Worker│ Scaled Worker Fleet                  │
│ Pool (Chromium)│ Auto-scaled on Queue Depth ──────────┘
└───────┬────────┘
        │
        │ Persist Audit Records & Metrics
        ▼
┌────────────────┐           ┌────────────────┐
│ PostgreSQL     │ Primary & │ Amazon S3 /    │ HTML Snapshot
│ Database       │ Replicas  │ Cloud Storage  │ Storage & Artifacts
└────────────────┘           └────────────────┘
```

### Component Breakdown
1. **Edge API Gateway (Cloudflare / AWS CloudFront)**:
   - Global Anycast CDN providing DDoS protection, WAF rules, SSL termination, and immediate edge caching for popular audit endpoints.
2. **API Service Cluster (Node.js / Express on Kubernetes)**:
   - Stateless microservice deployment handling authentication, validation, rate limiting, cache lookups, and response aggregation.
3. **Queue & In-Memory State (Redis Cluster)**:
   - Redis v7 Cluster with Multi-AZ replication.
   - Dual-purpose: L1/L2 audit result cache + BullMQ priority job queue for managing worker task distribution during 500-request bursts.
4. **Headless Worker Pool (Playwright / Chromium Pool)**:
   - Dedicated worker pods isolated from the API tier.
   - Maintains pre-warmed Chromium browser contexts with strict memory cgroups (512MB per container, max 4 browser instances per container).
5. **Persistent Database (PostgreSQL Managed Cloud SQL / RDS)**:
   - Stores historical audit logs, client API keys, domain analytics, and aggregated SLA performance records.
   - Read replicas offload analytical queries.
6. **Object Storage (S3 / GCS)**:
   - Stores full HTML DOM snapshots, page screenshots, and HAR performance network traces.

---

## 📊 2. Data Flow & Queueing Strategy

1. **Ingress & L1 Cache Check**:
   - Client sends `POST /api/v1/audit`. API service checks Redis cache using normalized URL key (`audit:cache:<hash_url>`).
   - **Cache Hit**: Returns result in `< 15ms` (SLA met).
2. **Burst Queueing Strategy**:
   - If **Cache Miss** and worker fleet is at capacity during a 500-request burst:
   - Request is pushed into BullMQ `audit-high-priority` or `audit-standard` Redis queue.
   - API tier uses Server-Sent Events (SSE) or HTTP Long Polling (`202 Accepted` + polling link) for deferred asynchronous completion, OR waits synchronously up to the client SLA timeout (3.0s).
3. **Worker Execution & Backpressure**:
   - Worker picks job, loads target URL using Chromium context with resource blocking (ignores ads/video streams to save bandwidth).
   - Extracts page metrics, security headers, DOM tree stats, and broken links.
4. **Cache Invalidation & Storage Write**:
   - Worker writes results to Redis with configurable TTL (e.g., 300s).
   - Async background logger streams audit result to PostgreSQL and S3.

---

## ⚖️ 3. Technology Decision Records (TDR)

| Component | Selected Technology | Alternative Rejected | Justification for Choice over Alternative |
| :--- | :--- | :--- | :--- |
| **Task Queue** | **BullMQ on Redis** | **AWS SQS** | BullMQ offers sub-millisecond job scheduling and atomic state transitions over Redis. SQS adds ~50-100ms API latency per enqueue/dequeue and lacks built-in priority deduplication for identical URLs. |
| **Worker Engine** | **Playwright Node.js Pool** | **AWS Lambda Serverless** | Headless Chrome in AWS Lambda suffers severe cold start latency (2-4 seconds), violating our 3.0s SLA. Pre-warmed Kubernetes worker pods execute audits in < 800ms. |
| **Cache Storage** | **Redis Cluster v7** | **Memcached** | Memcached lacks structured data types, TTL key events, and persistence. Redis supports atomic rate-limiting scripts (`INCRBY` + `EXPIRE`) and native queuing. |
| **Primary Database** | **PostgreSQL** | **MongoDB** | PostgreSQL provides strict schema validation, JSONB indexing for flexible audit metadata, and robust multi-region read replica scaling compared to Mongo document locking under write bursts. |

---

## 💥 4. Top 3 Failure Modes & Concrete Mitigations

### Failure Mode 1: Headless Browser Memory Leak & Worker OOM Crashes
- **Cause**: Chrome instances leak memory over hundreds of page loads under a 500-request burst, triggering Linux OOM Killer and dropping active audit tasks.
- **Mitigation**:
  - Enforce worker auto-recycle policy: Restart Chromium context after every 50 audits or 500MB memory consumption.
  - Implement process isolation using Docker resource limits (`memory: 768m`, `cpus: 1.5`).
  - Set queue job retry policy with exponential backoff (max 3 retries).

### Failure Mode 2: Target Site Tarpitting / Slow Loris Connection Exhaustion
- **Cause**: Target URLs intentionally delay HTTP response bytes (Tarpitting), occupying worker sockets and stalling the worker queue.
- **Mitigation**:
  - Enforce hard socket-level timeouts: 1.5s TTFB limit, 3s overall page fetch cutoff.
  - Abort response stream immediately once 2MB of HTML content is fetched.
  - Maintain target domain circuit breakers: If a domain fails 3 consecutive audits, temporarily block further audits for 10 minutes with HTTP 429.

### Failure Mode 3: Redis Connection Pool Exhaustion during 500-Request Burst
- **Cause**: Simultaneous API requests exhaust Redis server client connection limits (`maxclients`), causing API 500 internal server errors.
- **Mitigation**:
  - Implement Envoy proxy / Redis Sentinel connection pooling in front of Redis.
  - Use local in-process LRU cache (5-second fallback TTL) in API pods to absorb instant duplicate request storms before hitting Redis.

---

## 📈 5. Observability, Alerting & Zero-Downtime Rollback Plan

### Key SLIs / SLOs Monitored
- **SLO 1 (Availability)**: 99.9% of API requests return 2xx status.
- **SLO 2 (Latency - Cached)**: 99th percentile response time < 50ms.
- **SLO 3 (Latency - Fresh)**: 95th percentile response time < 2,500ms.

### Alerting Rules (Prometheus + PagerDuty)
- **P1 Critical**: API Error Rate > 2% over a 3-minute window.
- **P1 Critical**: Queue Backlog Depth > 200 jobs for > 60 seconds.
- **P2 Warning**: Redis Memory Usage > 80% capacity.
- **P2 Warning**: Worker CPU Utilization > 85% for > 5 minutes.

### Zero-Downtime Rollback Plan
1. **Deployment Architecture**: Kubernetes Canary Deployment (Argo Rollouts) with 10% traffic routing to new version.
2. **Automated Metric Gate**: Argo Rollouts monitors Prometheus metrics (`http_requests_failed_total` and `p95_latency_ms`) during a 5-minute evaluation window.
3. **Automated Instant Rollback**: If error rate exceeds 0.5% or p95 latency spikes above 3,500ms during canary, Argo automatically aborts rollout, reverts traffic 100% to previous revision within 5 seconds, and triggers a Discord/Slack alert notification.
