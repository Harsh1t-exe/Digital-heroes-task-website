export interface AuditRequestOptions {
  url: string;
  timeoutMs?: number;
  maxRedirects?: number;
  bypassCache?: boolean;
  checkLinks?: boolean;
  userAgent?: string;
}

export interface ScoreBreakdown {
  overall: number;
  performance: number;
  seo: number;
  security: number;
  accessibility: number;
}

export interface TimingBreakdown {
  dnsMs: number;
  connectMs: number;
  ttfbMs: number;
  downloadMs: number;
  totalMs: number;
}

export interface SecurityAudit {
  isHttps: boolean;
  hsts: boolean;
  csp: boolean;
  frameOptions: boolean;
  contentTypeOptions: boolean;
  certValid: boolean;
  securityScore: number;
  issues: string[];
}

export interface SeoAudit {
  title: string | null;
  metaDescription: string | null;
  canonical: string | null;
  h1Count: number;
  altImagesRatio: number;
  ogTagsCount: number;
  viewportPresent: boolean;
  seoScore: number;
  issues: string[];
}

export interface PerformanceAudit {
  contentLengthBytes: number;
  gzipEnabled: boolean;
  domNodeEstimate: number;
  imageCount: number;
  scriptCount: number;
  stylesheetCount: number;
  performanceScore: number;
  suggestions: string[];
}

export interface LinkSample {
  url: string;
  status: number;
  ok: boolean;
}

export interface LinksAudit {
  totalLinksFound: number;
  checkedLinks: LinkSample[];
  brokenLinkCount: number;
}

export interface AuditResult {
  id: string;
  requestId: string;
  url: string;
  finalUrl: string;
  statusCode: number;
  statusText: string;
  timestamp: string;
  cached: boolean;
  cacheTtlRemainingSeconds?: number;
  scores: ScoreBreakdown;
  timings: TimingBreakdown;
  security: SecurityAudit;
  seo: SeoAudit;
  performance: PerformanceAudit;
  links: LinksAudit;
  responseHeaders: Record<string, string>;
}

export interface AuditErrorResponse {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  timestamp: string;
  requestId: string;
  instance?: string;
}

export interface RateLimitStatus {
  limit: number;
  remaining: number;
  resetSeconds: number;
  clientIp: string;
}

export interface SystemMetrics {
  totalAuditsPerformed: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitRatioPercent: number;
  avgAuditDurationMs: number;
  rateLimitHits: number;
  activeConcurrencyCount: number;
  maxConcurrencyLimit: number;
  cacheWindowSeconds: number;
  uptimeSeconds: number;
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  requestId: string;
  clientIp: string;
  method: string;
  url: string;
  statusCode: number;
  durationMs: number;
  cacheStatus: 'HIT' | 'MISS' | 'BYPASS' | 'N/A';
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
}

export interface TestCaseResult {
  id: string;
  name: string;
  category: 'Validation' | 'Timeout & Concurrency' | 'Caching' | 'Rate Limiting' | 'Error Handling';
  passed: boolean;
  durationMs: number;
  message: string;
  actual?: any;
  expected?: any;
}

export interface TestSuiteRunResult {
  passedCount: number;
  failedCount: number;
  totalCount: number;
  totalDurationMs: number;
  results: TestCaseResult[];
  executedAt: string;
}
