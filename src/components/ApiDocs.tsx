import React, { useState } from 'react';
import {
  Code2,
  Copy,
  Check,
  Send,
  Layers,
  ShieldAlert,
  Server,
  ArrowRight,
  Database,
  Key
} from 'lucide-react';

export const ApiDocs: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live API Console State
  const [consoleEndpoint, setConsoleEndpoint] = useState('/api/v1/audit');
  const [consoleMethod, setConsoleMethod] = useState<'POST' | 'GET'>('POST');
  const [consoleBody, setConsoleBody] = useState('{\n  "url": "https://example.com",\n  "timeoutMs": 8000,\n  "bypassCache": false\n}');
  const [consoleResponse, setConsoleResponse] = useState<string | null>(null);
  const [consoleHeaders, setConsoleHeaders] = useState<Record<string, string>>({});
  const [consoleStatus, setConsoleStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const executeApiCall = async () => {
    setLoading(true);
    setConsoleResponse(null);
    setConsoleHeaders({});
    setConsoleStatus(null);

    try {
      const opts: RequestInit = {
        method: consoleMethod,
        headers: {
          'Content-Type': 'application/json',
          'X-Request-ID': `doc_test_${Math.random().toString(36).substring(2, 8)}`
        }
      };

      if (consoleMethod === 'POST' && consoleBody.trim()) {
        opts.body = consoleBody;
      }

      const res = await fetch(consoleEndpoint, opts);
      setConsoleStatus(res.status);

      const hdrs: Record<string, string> = {};
      res.headers.forEach((v, k) => {
        hdrs[k] = v;
      });
      setConsoleHeaders(hdrs);

      const data = await res.json();
      setConsoleResponse(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setConsoleStatus(500);
      setConsoleResponse(JSON.stringify({ error: err.message || 'Fetch failed' }, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const curlExample = `curl -X POST https://pagepulse.dev/api/v1/audit \\
  -H "Content-Type: application/json" \\
  -H "X-Request-ID: req_custom_123" \\
  -d '{
    "url": "https://example.com",
    "timeoutMs": 8000,
    "bypassCache": false
  }'`;

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-2">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Code2 className="w-6 h-6 text-cyan-400" />
          <span>Page Pulse REST API Specification</span>
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
          Production REST API contract following standard HTTP verbs, custom header correlation (`X-Request-ID`, `X-Cache`), rate limiting (`X-RateLimit-*`), and RFC 7807 structured error responses.
        </p>
      </div>

      {/* Endpoint Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Available API Endpoints</h3>

        <div className="space-y-3">
          {[
            {
              method: 'POST',
              path: '/api/v1/audit',
              desc: 'Perform a comprehensive page audit with caching, SSRF defense, timeouts & rate limiting.',
              badge: 'Core Audit'
            },
            {
              method: 'GET',
              path: '/api/v1/health',
              desc: 'Check cluster health and active runtime status.',
              badge: 'Monitoring'
            },
            {
              method: 'GET',
              path: '/api/v1/metrics',
              desc: 'Retrieve audit count, cache hit ratio, average duration & concurrency levels.',
              badge: 'Telemetry'
            },
            {
              method: 'GET',
              path: '/api/v1/logs',
              desc: 'Stream recent structured JSON log entries with correlation IDs.',
              badge: 'Observability'
            },
            {
              method: 'POST',
              path: '/api/v1/cache/clear',
              desc: 'Flushes all in-memory audit cache entries.',
              badge: 'Cache Mgmt'
            },
            {
              method: 'GET',
              path: '/api/v1/test/run',
              desc: 'Executes the automated unit test suite and returns pass/fail metrics.',
              badge: 'CI / Test'
            },
          ].map((ep) => (
            <div
              key={ep.path}
              className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center space-x-3 font-mono text-xs">
                <span
                  className={`px-2.5 py-1 rounded font-bold ${
                    ep.method === 'POST' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {ep.method}
                </span>
                <span className="text-white font-bold">{ep.path}</span>
              </div>
              <div className="flex items-center space-x-3 text-xs">
                <span className="text-slate-400">{ep.desc}</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold text-[10px] whitespace-nowrap">
                  {ep.badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* cURL & Example */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              <span>cURL Command Example</span>
            </h3>
            <button
              onClick={() => copyToClipboard(curlExample, 'curl')}
              className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-300 flex items-center gap-1.5 transition-colors"
            >
              {copiedId === 'curl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'curl' ? 'Copied!' : 'Copy cURL'}</span>
            </button>
          </div>

          <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
            {curlExample}
          </pre>
        </div>

        {/* Custom Headers Contract */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Response Header Protocol</span>
          </h3>

          <div className="space-y-2 text-xs font-mono">
            {[
              { header: 'X-Request-ID', desc: 'UUID or custom correlation ID passed/generated per request.' },
              { header: 'X-Cache', desc: 'Values: HIT, MISS, or BYPASS depending on cache status.' },
              { header: 'X-Cache-TTL', desc: 'Remaining cache validity window in seconds.' },
              { header: 'X-RateLimit-Limit', desc: 'Max request quota allocated per minute (e.g., 30).' },
              { header: 'X-RateLimit-Remaining', desc: 'Remaining request quota in current window.' },
              { header: 'X-RateLimit-Reset', desc: 'Seconds until current rate limit window resets.' },
            ].map((h) => (
              <div key={h.header} className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-center justify-between">
                <span className="text-cyan-400 font-bold">{h.header}</span>
                <span className="text-slate-400 text-right text-[11px]">{h.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Interactive API Console */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5 text-cyan-400" />
            <span>Live Interactive API Console</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">Environment: Local Production Engine</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Request Form */}
          <div className="space-y-4 text-xs">
            <div className="flex gap-2">
              <select
                value={consoleMethod}
                onChange={(e) => {
                  const m = e.target.value as 'POST' | 'GET';
                  setConsoleMethod(m);
                  if (m === 'GET' && consoleEndpoint === '/api/v1/audit') {
                    setConsoleEndpoint('/api/v1/health');
                  }
                }}
                className="bg-slate-950 border border-slate-800 text-cyan-400 font-bold rounded-xl px-3 py-2 focus:outline-none"
              >
                <option value="POST">POST</option>
                <option value="GET">GET</option>
              </select>

              <select
                value={consoleEndpoint}
                onChange={(e) => setConsoleEndpoint(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 text-white font-mono rounded-xl px-3 py-2 focus:outline-none"
              >
                <option value="/api/v1/audit">/api/v1/audit</option>
                <option value="/api/v1/health">/api/v1/health</option>
                <option value="/api/v1/metrics">/api/v1/metrics</option>
                <option value="/api/v1/logs">/api/v1/logs</option>
                <option value="/api/v1/test/run">/api/v1/test/run</option>
              </select>
            </div>

            {consoleMethod === 'POST' && (
              <div className="space-y-1">
                <span className="text-slate-400 block font-mono">Request JSON Payload:</span>
                <textarea
                  value={consoleBody}
                  onChange={(e) => setConsoleBody(e.target.value)}
                  rows={6}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
                />
              </div>
            )}

            <button
              onClick={executeApiCall}
              disabled={loading}
              className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? 'Sending Request...' : 'Send API Request'}</span>
            </button>
          </div>

          {/* Response Inspector */}
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-400">Response Console</span>
              {consoleStatus && (
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    consoleStatus >= 200 && consoleStatus < 300
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  HTTP {consoleStatus}
                </span>
              )}
            </div>

            {/* Headers Dump */}
            {Object.keys(consoleHeaders).length > 0 && (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1 font-mono text-[11px]">
                <span className="text-slate-500 block font-bold uppercase tracking-wider">Response Headers:</span>
                {Object.entries(consoleHeaders).map(([k, v]) => (
                  <div key={k} className="flex justify-between text-slate-300">
                    <span className="text-cyan-400">{k}:</span>
                    <span className="truncate max-w-xs">{v}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Body Payload */}
            <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-slate-300 max-h-64 overflow-y-auto">
              {consoleResponse || '// Click "Send API Request" to test live endpoint.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
