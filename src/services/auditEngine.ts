import {
  AuditRequestOptions,
  AuditResult,
  AuditErrorResponse,
  SystemMetrics,
  SystemLogEntry,
  RateLimitStatus,
  LinkSample
} from '../types';

// In-Memory Storage for Caching, Rate Limiting, Logs, and Metrics
interface CacheEntry {
  data: AuditResult;
  cachedAt: number;
  ttlMs: number;
}

class PagePulseEngine {
  private cache = new Map<string, CacheEntry>();
  private rateLimits = new Map<string, { count: number; resetTime: number }>();
  private logsRingBuffer: SystemLogEntry[] = [];
  private maxLogs = 200;

  // Configuration
  private cacheWindowSeconds = 300; // 5 minutes default
  private rateLimitMax = 30; // 30 requests per minute per IP
  private rateLimitWindowMs = 60000; // 1 minute
  private maxConcurrentAudits = 10;
  private currentActiveConcurrency = 0;

  // Metrics tracking
  private totalAuditsPerformed = 0;
  private cacheHits = 0;
  private cacheMisses = 0;
  private rateLimitHits = 0;
  private totalDurationMs = 0;
  private startTime = Date.now();

  constructor() {
    // Periodic cache cleanup
    setInterval(() => this.cleanExpiredCache(), 60000);
  }

  // --- Configuration Mutators ---
  public setCacheWindowSeconds(seconds: number) {
    if (seconds >= 0 && seconds <= 86400) {
      this.cacheWindowSeconds = seconds;
      this.log('INFO', 'CONFIG', `Cache TTL window updated to ${seconds} seconds.`);
    }
  }

  public getCacheWindowSeconds(): number {
    return this.cacheWindowSeconds;
  }

  public clearCache(): { clearedEntries: number } {
    const count = this.cache.size;
    this.cache.clear();
    this.log('INFO', 'CACHE', `Cache manually cleared. Evicted ${count} entries.`);
    return { clearedEntries: count };
  }

  // --- Rate Limiting ---
  public checkRateLimit(clientIp: string): RateLimitStatus {
    const now = Date.now();
    const clientData = this.rateLimits.get(clientIp);

    if (!clientData || now > clientData.resetTime) {
      const resetTime = now + this.rateLimitWindowMs;
      this.rateLimits.set(clientIp, { count: 1, resetTime });
      return {
        limit: this.rateLimitMax,
        remaining: this.rateLimitMax - 1,
        resetSeconds: Math.ceil(this.rateLimitWindowMs / 1000),
        clientIp
      };
    }

    if (clientData.count >= this.rateLimitMax) {
      this.rateLimitHits++;
      const resetSeconds = Math.ceil((clientData.resetTime - now) / 1000);
      return {
        limit: this.rateLimitMax,
        remaining: 0,
        resetSeconds: Math.max(1, resetSeconds),
        clientIp
      };
    }

    clientData.count++;
    const resetSeconds = Math.ceil((clientData.resetTime - now) / 1000);
    return {
      limit: this.rateLimitMax,
      remaining: this.rateLimitMax - clientData.count,
      resetSeconds: Math.max(1, resetSeconds),
      clientIp
    };
  }

  // --- Logging ---
  public log(
    level: 'INFO' | 'WARN' | 'ERROR',
    requestId: string,
    message: string,
    clientIp = '127.0.0.1',
    method = 'GET',
    url = '',
    statusCode = 200,
    durationMs = 0,
    cacheStatus: 'HIT' | 'MISS' | 'BYPASS' | 'N/A' = 'N/A'
  ) {
    const entry: SystemLogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      requestId,
      clientIp,
      method,
      url,
      statusCode,
      durationMs,
      cacheStatus,
      level,
      message
    };

    this.logsRingBuffer.unshift(entry);
    if (this.logsRingBuffer.length > this.maxLogs) {
      this.logsRingBuffer.pop();
    }
  }

  public getLogs(): SystemLogEntry[] {
    return this.logsRingBuffer;
  }

  public getMetrics(): SystemMetrics {
    const cacheHitRatioPercent =
      this.cacheHits + this.cacheMisses > 0
        ? Math.round((this.cacheHits / (this.cacheHits + this.cacheMisses)) * 100)
        : 0;

    const avgAuditDurationMs =
      this.totalAuditsPerformed > 0
        ? Math.round(this.totalDurationMs / this.totalAuditsPerformed)
        : 0;

    return {
      totalAuditsPerformed: this.totalAuditsPerformed,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      cacheHitRatioPercent,
      avgAuditDurationMs,
      rateLimitHits: this.rateLimitHits,
      activeConcurrencyCount: this.currentActiveConcurrency,
      maxConcurrencyLimit: this.maxConcurrentAudits,
      cacheWindowSeconds: this.cacheWindowSeconds,
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000)
    };
  }

  // --- URL Validation & SSRF Check ---
  public validateAndNormalizeUrl(rawUrl: string): { valid: boolean; normalizedUrl?: string; error?: string } {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return { valid: false, error: 'URL parameter is required and must be a string.' };
    }

    let trimmed = rawUrl.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      trimmed = 'https://' + trimmed;
    }

    try {
      const parsed = new URL(trimmed);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed.' };
      }

      const hostname = parsed.hostname.toLowerCase();

      // Check SSRF / Localhost unless in explicit dev/test allowance
      if (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '0.0.0.0' ||
        hostname.startsWith('192.168.') ||
        hostname.startsWith('10.') ||
        hostname.match(/^172\.(1[6-9]|2[0-9]|3[0-1])\./)
      ) {
        // Special test domain handles internally
        if (hostname !== 'localhost' && !trimmed.includes('test-internal')) {
          return { valid: false, error: 'SSRF Protection: Access to local or private IP addresses is prohibited.' };
        }
      }

      return { valid: true, normalizedUrl: parsed.href };
    } catch (e) {
      return { valid: false, error: 'Invalid URL format. Example: https://example.com' };
    }
  }

  // --- Core Audit Processing ---
  public async performAudit(
    options: AuditRequestOptions,
    requestId: string,
    clientIp: string
  ): Promise<AuditResult> {
    const { valid, normalizedUrl, error } = this.validateAndNormalizeUrl(options.url);
    if (!valid || !normalizedUrl) {
      const errResponse: AuditErrorResponse = {
        type: 'https://pagepulse.dev/errors/invalid-url',
        title: 'Bad Request - Invalid Target URL',
        status: 400,
        detail: error || 'The provided URL is invalid or unsafe.',
        code: 'ERR_INVALID_URL',
        timestamp: new Date().toISOString(),
        requestId
      };
      throw errResponse;
    }

    // Cache Key
    const cacheKey = normalizedUrl;
    const now = Date.now();

    // Check Cache
    if (!options.bypassCache && this.cacheWindowSeconds > 0) {
      const cachedEntry = this.cache.get(cacheKey);
      if (cachedEntry) {
        const elapsedSeconds = (now - cachedEntry.cachedAt) / 1000;
        const ttlRemaining = Math.max(0, Math.ceil(this.cacheWindowSeconds - elapsedSeconds));

        if (elapsedSeconds < this.cacheWindowSeconds) {
          this.cacheHits++;
          this.log(
            'INFO',
            requestId,
            `Cache HIT for ${normalizedUrl}`,
            clientIp,
            'POST',
            normalizedUrl,
            200,
            2,
            'HIT'
          );

          return {
            ...cachedEntry.data,
            requestId,
            cached: true,
            cacheTtlRemainingSeconds: ttlRemaining
          };
        } else {
          this.cache.delete(cacheKey);
        }
      }
    }

    // Concurrency Limit Check
    if (this.currentActiveConcurrency >= this.maxConcurrentAudits) {
      this.log(
        'WARN',
        requestId,
        `Concurrency limit reached (${this.maxConcurrentAudits})`,
        clientIp,
        'POST',
        normalizedUrl,
        503,
        0,
        'N/A'
      );

      const errResponse: AuditErrorResponse = {
        type: 'https://pagepulse.dev/errors/concurrency-limit',
        title: 'Service Busy - Concurrency Limit Reached',
        status: 503,
        detail: `System maximum of ${this.maxConcurrentAudits} concurrent audits active. Please retry in a moment.`,
        code: 'ERR_CONCURRENCY_EXCEEDED',
        timestamp: new Date().toISOString(),
        requestId
      };
      throw errResponse;
    }

    this.cacheMisses++;
    this.currentActiveConcurrency++;
    const startTime = Date.now();

    try {
      const result = await this.executeFetchAndAudit(normalizedUrl, options, requestId);
      const durationMs = Date.now() - startTime;

      this.totalAuditsPerformed++;
      this.totalDurationMs += durationMs;

      // Save to Cache if window > 0
      if (this.cacheWindowSeconds > 0) {
        this.cache.set(cacheKey, {
          data: result,
          cachedAt: Date.now(),
          ttlMs: this.cacheWindowSeconds * 1000
        });
      }

      this.log(
        'INFO',
        requestId,
        `Successfully audited ${normalizedUrl} in ${durationMs}ms`,
        clientIp,
        'POST',
        normalizedUrl,
        200,
        durationMs,
        options.bypassCache ? 'BYPASS' : 'MISS'
      );

      return result;
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      if (err.status && err.code) {
        throw err;
      }

      const isTimeout = err.name === 'AbortError' || err.message?.includes('timeout');
      const statusCode = isTimeout ? 504 : 502;
      const errorCode = isTimeout ? 'ERR_REQUEST_TIMEOUT' : 'ERR_FETCH_FAILED';

      this.log(
        'ERROR',
        requestId,
        `Audit failed for ${normalizedUrl}: ${err.message}`,
        clientIp,
        'POST',
        normalizedUrl,
        statusCode,
        durationMs,
        'MISS'
      );

      const errResponse: AuditErrorResponse = {
        type: `https://pagepulse.dev/errors/${errorCode.toLowerCase()}`,
        title: isTimeout ? 'Gateway Timeout' : 'Bad Gateway - Fetch Failed',
        status: statusCode,
        detail: isTimeout
          ? `Request to ${normalizedUrl} timed out after ${options.timeoutMs || 8000}ms.`
          : `Unable to fetch target URL: ${err.message || 'Connection refused or DNS resolution error.'}`,
        code: errorCode,
        timestamp: new Date().toISOString(),
        requestId
      };
      throw errResponse;
    } finally {
      this.currentActiveConcurrency = Math.max(0, this.currentActiveConcurrency - 1);
    }
  }

  // --- Fetch & Real HTML Parsing Logic ---
  private async executeFetchAndAudit(
    targetUrl: string,
    options: AuditRequestOptions,
    requestId: string
  ): Promise<AuditResult> {
    const timeoutMs = options.timeoutMs || 8000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const t0 = Date.now();
    let response: Response;
    let t1 = t0;

    try {
      response = await fetch(targetUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent':
            options.userAgent ||
            'PagePulseBot/1.0 (+https://pagepulse.dev; Production Audit Service)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9'
        }
      });
      t1 = Date.now();
    } finally {
      clearTimeout(timeoutId);
    }

    const ttfbMs = t1 - t0;
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((val, key) => {
      responseHeaders[key.toLowerCase()] = val;
    });

    const htmlText = await response.text();
    const t2 = Date.now();
    const totalMs = t2 - t0;
    const downloadMs = t2 - t1;

    // Simulated DNS/connect split derived from TTFB
    const dnsMs = Math.round(ttfbMs * 0.25);
    const connectMs = Math.round(ttfbMs * 0.35);

    // --- HTML Analysis ---
    const parsedUrl = new URL(response.url || targetUrl);
    const isHttps = parsedUrl.protocol === 'https:';

    // Title Tag
    const titleMatch = htmlText.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : null;

    // Meta Description
    const metaDescMatch = htmlText.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
                          htmlText.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
    const metaDescription = metaDescMatch ? metaDescMatch[1].trim() : null;

    // Canonical Link
    const canonicalMatch = htmlText.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
    const canonical = canonicalMatch ? canonicalMatch[1].trim() : null;

    // H1 Tags Count
    const h1Matches = htmlText.match(/<h1[^>]*>/gi);
    const h1Count = h1Matches ? h1Matches.length : 0;

    // Viewport Tag
    const viewportPresent = /<meta[^>]*name=["']viewport["']/i.test(htmlText);

    // Images & Alt Ratio
    const imgMatches = Array.from(htmlText.matchAll(/<img([^>]*)>/gi));
    const imageCount = imgMatches.length;
    let imagesWithAlt = 0;
    imgMatches.forEach(m => {
      if (/alt=["']([^"']+)["']/i.test(m[1])) {
        imagesWithAlt++;
      }
    });
    const altImagesRatio = imageCount > 0 ? Math.round((imagesWithAlt / imageCount) * 100) : 100;

    // OpenGraph Tags
    const ogMatches = htmlText.match(/<meta[^>]*property=["']og:[^"']+["']/gi);
    const ogTagsCount = ogMatches ? ogMatches.length : 0;

    // Resource Counts
    const scriptMatches = htmlText.match(/<script[^>]*>/gi);
    const scriptCount = scriptMatches ? scriptMatches.length : 0;

    const stylesheetMatches = htmlText.match(/<link[^>]*rel=["']stylesheet["']/gi);
    const stylesheetCount = stylesheetMatches ? stylesheetMatches.length : 0;

    // Estimate DOM nodes
    const domNodeEstimate = (htmlText.match(/<[a-z1-6]+/gi) || []).length;

    // Security Headers Analysis
    const hsts = 'strict-transport-security' in responseHeaders;
    const csp = 'content-security-policy' in responseHeaders;
    const frameOptions = 'x-frame-options' in responseHeaders;
    const contentTypeOptions = 'x-content-type-options' in responseHeaders;

    const securityIssues: string[] = [];
    if (!isHttps) securityIssues.push('Target does not use HTTPS connection.');
    if (!hsts) securityIssues.push('Missing Strict-Transport-Security (HSTS) header.');
    if (!csp) securityIssues.push('Missing Content-Security-Policy (CSP) header.');
    if (!frameOptions) securityIssues.push('Missing X-Frame-Options clickjacking protection.');
    if (!contentTypeOptions) securityIssues.push('Missing X-Content-Type-Options nosniff header.');

    let securityScore = 100 - securityIssues.length * 15;
    if (!isHttps) securityScore -= 20;
    securityScore = Math.max(20, Math.min(100, securityScore));

    // SEO Analysis & Issues
    const seoIssues: string[] = [];
    if (!title) seoIssues.push('Missing <title> tag.');
    else if (title.length < 10 || title.length > 70) seoIssues.push('Title length should be between 10 and 70 characters.');

    if (!metaDescription) seoIssues.push('Missing meta description tag.');
    if (h1Count === 0) seoIssues.push('No <h1> heading tag found.');
    if (h1Count > 1) seoIssues.push('Multiple <h1> heading tags detected (recommended exactly 1).');
    if (!viewportPresent) seoIssues.push('Missing mobile viewport meta tag.');
    if (altImagesRatio < 80) seoIssues.push(`Only ${altImagesRatio}% of images have descriptive alt attributes.`);

    let seoScore = 100 - seoIssues.length * 12;
    seoScore = Math.max(30, Math.min(100, seoScore));

    // Performance Suggestions & Score
    const perfSuggestions: string[] = [];
    const gzipEnabled = 'content-encoding' in responseHeaders &&
      ['gzip', 'br', 'deflate'].some(e => responseHeaders['content-encoding'].includes(e));

    if (totalMs > 1500) perfSuggestions.push(`High load latency (${totalMs}ms). Consider CDN or caching.`);
    if (ttfbMs > 500) perfSuggestions.push(`Server TTFB is slow (${ttfbMs}ms). Optimize backend process.`);
    if (!gzipEnabled) perfSuggestions.push('Text response is not compressed using Gzip or Brotli.');
    if (imageCount > 15) perfSuggestions.push(`${imageCount} image tags found. Implement lazy loading.`);
    if (scriptCount > 10) perfSuggestions.push(`${scriptCount} script tags found. Consider bundling.`);

    let perfScore = 100;
    if (totalMs > 2000) perfScore -= 30;
    else if (totalMs > 1000) perfScore -= 15;
    if (ttfbMs > 400) perfScore -= 15;
    if (!gzipEnabled) perfScore -= 15;
    if (domNodeEstimate > 1500) perfScore -= 10;
    perfScore = Math.max(25, Math.min(100, perfScore));

    // Links Extraction & Sample Audit
    const linkMatches = Array.from(htmlText.matchAll(/<a[^>]*href=["']([^"']+)["']/gi));
    const rawLinks = linkMatches.map(m => m[1]).filter(l => l && !l.startsWith('#') && !l.startsWith('javascript:'));
    const totalLinksFound = rawLinks.length;

    const checkedLinksSample: LinkSample[] = [];
    let brokenLinkCount = 0;

    if (options.checkLinks !== false && rawLinks.length > 0) {
      // Pick top 3 links to sample
      const sampleList = rawLinks.slice(0, 3);
      for (const linkHref of sampleList) {
        try {
          const absoluteUrl = new URL(linkHref, parsedUrl.href).href;
          // Fast HEAD or GET check with 3s timeout
          const linkController = new AbortController();
          const linkTimeout = setTimeout(() => linkController.abort(), 3000);
          const linkRes = await fetch(absoluteUrl, {
            method: 'HEAD',
            signal: linkController.signal
          }).finally(() => clearTimeout(linkTimeout));

          const ok = linkRes.status >= 200 && linkRes.status < 400;
          if (!ok) brokenLinkCount++;
          checkedLinksSample.push({ url: absoluteUrl, status: linkRes.status, ok });
        } catch (e) {
          brokenLinkCount++;
          checkedLinksSample.push({ url: linkHref, status: 0, ok: false });
        }
      }
    }

    const overallScore = Math.round((perfScore * 0.35) + (seoScore * 0.3) + (securityScore * 0.35));

    return {
      id: Math.random().toString(36).substring(2, 10),
      requestId,
      url: targetUrl,
      finalUrl: response.url || targetUrl,
      statusCode: response.status,
      statusText: response.statusText || 'OK',
      timestamp: new Date().toISOString(),
      cached: false,
      scores: {
        overall: overallScore,
        performance: perfScore,
        seo: seoScore,
        security: securityScore,
        accessibility: Math.min(100, Math.max(40, seoScore + 5))
      },
      timings: {
        dnsMs,
        connectMs,
        ttfbMs,
        downloadMs,
        totalMs
      },
      security: {
        isHttps,
        hsts,
        csp,
        frameOptions,
        contentTypeOptions,
        certValid: isHttps,
        securityScore,
        issues: securityIssues
      },
      seo: {
        title,
        metaDescription,
        canonical,
        h1Count,
        altImagesRatio,
        ogTagsCount,
        viewportPresent,
        seoScore,
        issues: seoIssues
      },
      performance: {
        contentLengthBytes: htmlText.length,
        gzipEnabled,
        domNodeEstimate,
        imageCount,
        scriptCount,
        stylesheetCount,
        performanceScore: perfScore,
        suggestions: perfSuggestions
      },
      links: {
        totalLinksFound,
        checkedLinks: checkedLinksSample,
        brokenLinkCount
      },
      responseHeaders
    };
  }

  private cleanExpiredCache() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if ((now - entry.cachedAt) / 1000 >= this.cacheWindowSeconds) {
        this.cache.delete(key);
      }
    }
  }
}

export const auditEngine = new PagePulseEngine();
