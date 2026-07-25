import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { auditEngine } from './src/services/auditEngine';
import { executeFullTestSuite } from './src/services/testRunner';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // CORS Middleware
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Request-ID, X-API-Key');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // Request ID & Rate Limiting Middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers['x-request-id'] as string) || `req_${Math.random().toString(36).substring(2, 10)}`;
    res.setHeader('X-Request-ID', requestId);
    (req as any).requestId = requestId;

    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || '127.0.0.1';
    (req as any).clientIp = clientIp;

    // Apply rate limit for API routes
    if (req.path.startsWith('/api/')) {
      const rateLimitStatus = auditEngine.checkRateLimit(clientIp);
      res.setHeader('X-RateLimit-Limit', rateLimitStatus.limit);
      res.setHeader('X-RateLimit-Remaining', rateLimitStatus.remaining);
      res.setHeader('X-RateLimit-Reset', rateLimitStatus.resetSeconds);

      if (rateLimitStatus.remaining < 0) {
        res.status(429).json({
          type: 'https://pagepulse.dev/errors/rate-limit-exceeded',
          title: 'Too Many Requests',
          status: 429,
          detail: `Rate limit of ${rateLimitStatus.limit} requests per minute exceeded. Retry in ${rateLimitStatus.resetSeconds} seconds.`,
          code: 'ERR_RATE_LIMIT_EXCEEDED',
          timestamp: new Date().toISOString(),
          requestId
        });
        return;
      }
    }

    next();
  });

  // --- API ENDPOINTS ---

  // Health Check Endpoint
  app.get('/api/v1/health', (req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      service: 'Page Pulse Production Audit API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'production'
    });
  });

  // Perform Audit Endpoint
  app.post('/api/v1/audit', async (req: Request, res: Response) => {
    const requestId = (req as any).requestId;
    const clientIp = (req as any).clientIp;
    const { url, timeoutMs, bypassCache, checkLinks } = req.body || {};

    try {
      const result = await auditEngine.performAudit(
        { url, timeoutMs, bypassCache, checkLinks },
        requestId,
        clientIp
      );

      res.setHeader('X-Cache', result.cached ? 'HIT' : bypassCache ? 'BYPASS' : 'MISS');
      if (result.cacheTtlRemainingSeconds !== undefined) {
        res.setHeader('X-Cache-TTL', result.cacheTtlRemainingSeconds);
      }

      res.status(200).json(result);
    } catch (error: any) {
      const statusCode = error.status || 500;
      res.status(statusCode).json(error);
    }
  });

  // Get Metrics Endpoint
  app.get('/api/v1/metrics', (req: Request, res: Response) => {
    const metrics = auditEngine.getMetrics();
    res.json(metrics);
  });

  // Get Structured System Logs Endpoint
  app.get('/api/v1/logs', (req: Request, res: Response) => {
    const logs = auditEngine.getLogs();
    res.json(logs);
  });

  // Cache Management Endpoints
  app.post('/api/v1/cache/clear', (req: Request, res: Response) => {
    const result = auditEngine.clearCache();
    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/v1/cache/config', (req: Request, res: Response) => {
    const { windowSeconds } = req.body || {};
    if (typeof windowSeconds === 'number') {
      auditEngine.setCacheWindowSeconds(windowSeconds);
      res.json({
        success: true,
        cacheWindowSeconds: auditEngine.getCacheWindowSeconds(),
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(400).json({
        error: 'windowSeconds must be a number in seconds'
      });
    }
  });

  // Run Test Suite Endpoint
  app.get('/api/v1/test/run', async (req: Request, res: Response) => {
    try {
      const testResults = await executeFullTestSuite();
      res.json(testResults);
    } catch (err: any) {
      res.status(500).json({
        error: 'Failed to execute test suite',
        detail: err.message
      });
    }
  });

  // --- VITE MIDDLEWARE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Page Pulse Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
