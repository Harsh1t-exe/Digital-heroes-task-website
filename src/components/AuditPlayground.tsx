import React, { useState } from 'react';
import {
  Search,
  Zap,
  ShieldCheck,
  Globe,
  Clock,
  Gauge,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Database,
  Lock,
  Layers,
  FileCode,
  Link2,
  Info
} from 'lucide-react';
import { AuditResult, AuditErrorResponse } from '../types';

export const AuditPlayground: React.FC = () => {
  const [url, setUrl] = useState('https://example.com');
  const [timeoutMs, setTimeoutMs] = useState(8000);
  const [bypassCache, setBypassCache] = useState(false);
  const [checkLinks, setCheckLinks] = useState(true);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [error, setError] = useState<AuditErrorResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'seo' | 'security' | 'perf' | 'links' | 'headers' | 'raw'>('overview');

  const presets = [
    { label: 'Example Domain', url: 'https://example.com' },
    { label: 'Google', url: 'https://google.com' },
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'Test 404 Page', url: 'https://httpbin.org/status/404' },
    { label: 'Slow 10s Endpoint', url: 'https://httpbin.org/delay/10' },
  ];

  const handleAudit = async (overrideUrl?: string) => {
    const targetUrl = overrideUrl || url;
    if (!targetUrl.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-ID': `client_${Math.random().toString(36).substring(2, 9)}`
        },
        body: JSON.stringify({
          url: targetUrl,
          timeoutMs,
          bypassCache,
          checkLinks
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data as AuditErrorResponse);
        setResult(null);
      } else {
        setResult(data as AuditResult);
        setError(null);
      }
    } catch (err: any) {
      setError({
        type: 'https://pagepulse.dev/errors/network-error',
        title: 'Connection Error',
        status: 500,
        detail: err.message || 'Failed to connect to Page Pulse server.',
        code: 'ERR_CLIENT_FETCH',
        timestamp: new Date().toISOString(),
        requestId: 'client_err'
      });
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 70) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  const getScoreRing = (score: number) => {
    if (score >= 90) return 'border-emerald-500 text-emerald-400';
    if (score >= 70) return 'border-amber-500 text-amber-400';
    return 'border-rose-500 text-rose-400';
  };

  return (
    <div className="space-y-6">
      {/* Search Bar & Options Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-400" />
            <span>Audit Web Page URL</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Perform production-grade URL inspection with real-time latency breakdown, SEO, security header checks, performance scoring, and link sampling.
          </p>
        </div>

        {/* Input Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Globe className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-500" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter target URL (e.g. https://example.com)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleAudit()}
            />
          </div>
          <button
            onClick={() => handleAudit()}
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Auditing...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Run Audit</span>
              </>
            )}
          </button>
        </div>

        {/* Presets & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80 text-xs">
          {/* Preset Buttons */}
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-slate-500 font-medium">Quick Presets:</span>
            {presets.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setUrl(preset.url);
                  handleAudit(preset.url);
                }}
                className="px-2.5 py-1 bg-slate-800/60 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-700/60 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Config Controls */}
          <div className="flex items-center space-x-4 text-slate-400">
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={bypassCache}
                onChange={(e) => setBypassCache(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500 w-3.5 h-3.5"
              />
              <span>Bypass Cache</span>
            </label>

            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={checkLinks}
                onChange={(e) => setCheckLinks(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500 w-3.5 h-3.5"
              />
              <span>Check Sample Links</span>
            </label>

            <div className="flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>Timeout:</span>
              <select
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
                className="bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-slate-300 focus:outline-none"
              >
                <option value={2000}>2s</option>
                <option value={5000}>5s</option>
                <option value={8000}>8s (default)</option>
                <option value={15000}>15s</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message RFC 7807 */}
      {error && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-5 text-rose-200 shadow-xl space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-rose-300">{error.title}</h3>
                <span className="text-xs font-mono bg-rose-900/60 px-2 py-0.5 rounded border border-rose-500/30">
                  HTTP {error.status} ({error.code})
                </span>
              </div>
              <p className="text-xs text-rose-200/90 leading-relaxed">{error.detail}</p>
            </div>
          </div>
          <div className="pt-2 border-t border-rose-900/50 flex items-center justify-between text-[11px] font-mono text-rose-400/80">
            <span>Request ID: {error.requestId}</span>
            <span>Timestamp: {new Date(error.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
      )}

      {/* Audit Result Display */}
      {result && (
        <div className="space-y-6">
          {/* Result Header & Status Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center space-x-3">
                  <span
                    className={`px-3 py-1 text-xs font-bold font-mono rounded-lg border ${
                      result.statusCode >= 200 && result.statusCode < 300
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    HTTP {result.statusCode} {result.statusText}
                  </span>

                  <span
                    className={`px-3 py-1 text-xs font-bold rounded-lg border flex items-center gap-1.5 ${
                      result.cached
                        ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                        : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                    }`}
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>X-Cache: {result.cached ? `HIT (${result.cacheTtlRemainingSeconds}s TTL)` : 'MISS'}</span>
                  </span>
                </div>

                <a
                  href={result.finalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-lg font-bold text-white hover:text-cyan-400 flex items-center gap-2 mt-2 transition-colors group"
                >
                  <span className="truncate max-w-xl">{result.finalUrl}</span>
                  <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-cyan-400" />
                </a>
              </div>

              <div className="flex items-center space-x-4 text-xs font-mono text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div>
                  <span className="text-slate-500 block">Total Duration</span>
                  <span className="text-cyan-400 font-bold text-sm">{result.timings.totalMs} ms</span>
                </div>
                <div className="border-l border-slate-800 pl-4">
                  <span className="text-slate-500 block">Request ID</span>
                  <span className="text-slate-300 font-bold">{result.requestId}</span>
                </div>
              </div>
            </div>

            {/* Score Breakdown Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Overall Score', score: result.scores.overall, icon: Gauge },
                { label: 'Performance', score: result.scores.performance, icon: Zap },
                { label: 'SEO Audit', score: result.scores.seo, icon: Search },
                { label: 'Security', score: result.scores.security, icon: ShieldCheck },
                { label: 'Accessibility', score: result.scores.accessibility, icon: Globe },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.label}
                    className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center text-center space-y-2 hover:border-slate-700 transition-all"
                  >
                    <Icon className="w-4 h-4 text-slate-400" />
                    <div className={`w-12 h-12 rounded-full border-2 ${getScoreRing(s.score)} flex items-center justify-center font-bold text-base bg-slate-900`}>
                      {s.score}
                    </div>
                    <span className="text-xs font-medium text-slate-300">{s.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Timings Visual Breakdown Bar */}
            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  Latency Breakdown ({result.timings.totalMs}ms total)
                </span>
                <span className="text-slate-500 font-mono">TTFB: {result.timings.ttfbMs}ms</span>
              </div>

              {/* Progress Bar */}
              <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden flex">
                <div style={{ width: `${Math.max(5, (result.timings.dnsMs / result.timings.totalMs) * 100)}%` }} className="bg-blue-500" title={`DNS: ${result.timings.dnsMs}ms`} />
                <div style={{ width: `${Math.max(5, (result.timings.connectMs / result.timings.totalMs) * 100)}%` }} className="bg-purple-500" title={`TCP/TLS: ${result.timings.connectMs}ms`} />
                <div style={{ width: `${Math.max(10, (result.timings.ttfbMs / result.timings.totalMs) * 100)}%` }} className="bg-amber-500" title={`TTFB: ${result.timings.ttfbMs}ms`} />
                <div style={{ width: `${Math.max(5, (result.timings.downloadMs / result.timings.totalMs) * 100)}%` }} className="bg-emerald-500" title={`Download: ${result.timings.downloadMs}ms`} />
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-400 pt-1">
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" />DNS: {result.timings.dnsMs}ms</div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-500" />Connect: {result.timings.connectMs}ms</div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" />TTFB: {result.timings.ttfbMs}ms</div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" />Download: {result.timings.downloadMs}ms</div>
              </div>
            </div>
          </div>

          {/* Tab Navigation for Detailed Sections */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 overflow-x-auto no-scrollbar text-xs font-semibold">
              {[
                { id: 'overview', label: 'Overview & Summary', icon: Gauge },
                { id: 'seo', label: 'SEO & Accessibility', icon: Search },
                { id: 'security', label: 'Security & Headers', icon: ShieldCheck },
                { id: 'perf', label: 'Performance Metrics', icon: Zap },
                { id: 'links', label: 'Link Audit Sample', icon: Link2 },
                { id: 'headers', label: 'Response Headers', icon: Layers },
                { id: 'raw', label: 'Raw JSON Payload', icon: FileCode },
              ].map((t) => {
                const Icon = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT: Overview */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Search className="w-4 h-4 text-cyan-400" />
                    SEO Quick Summary
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-start gap-2">
                      <span className="font-semibold text-slate-400 min-w-[80px]">Title:</span>
                      <span className="text-white truncate">{result.seo.title || 'Missing'}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-semibold text-slate-400 min-w-[80px]">Meta Desc:</span>
                      <span className="text-slate-300 line-clamp-2">{result.seo.metaDescription || 'Missing'}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-semibold text-slate-400 min-w-[80px]">H1 Count:</span>
                      <span className="text-white font-mono">{result.seo.h1Count}</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Security Baseline
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-center justify-between">
                      <span>HTTPS Connection</span>
                      {result.security.isHttps ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                    </li>
                    <li className="flex items-center justify-between">
                      <span>HSTS Header</span>
                      {result.security.hsts ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-amber-400" />}
                    </li>
                    <li className="flex items-center justify-between">
                      <span>CSP Protection</span>
                      {result.security.csp ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-amber-400" />}
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {/* TAB CONTENT: SEO */}
            {activeTab === 'seo' && (
              <div className="space-y-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-500 block mb-1">Page Title</span>
                      <p className="bg-slate-900 p-2.5 rounded border border-slate-800 font-medium text-white">
                        {result.seo.title || <span className="text-rose-400 italic">No &lt;title&gt; tag found</span>}
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-1">Canonical Tag</span>
                      <p className="bg-slate-900 p-2.5 rounded border border-slate-800 font-mono text-slate-300 truncate">
                        {result.seo.canonical || <span className="text-slate-500 italic">No canonical tag</span>}
                      </p>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 block mb-1">Meta Description</span>
                    <p className="bg-slate-900 p-2.5 rounded border border-slate-800 text-slate-300">
                      {result.seo.metaDescription || <span className="text-amber-400 italic">No meta description tag found</span>}
                    </p>
                  </div>
                </div>

                {/* Issues List */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">SEO Audit Findings</h4>
                  {result.seo.issues.length === 0 ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>No critical SEO issues detected! Excellent structure.</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {result.seo.issues.map((iss, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{iss}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Security */}
            {activeTab === 'security' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'HTTPS Encryption', pass: result.security.isHttps, desc: 'Encrypts client-server traffic' },
                    { label: 'HSTS Header', pass: result.security.hsts, desc: 'Enforces strict transport security' },
                    { label: 'Content Security Policy (CSP)', pass: result.security.csp, desc: 'Prevents XSS attacks' },
                    { label: 'X-Frame-Options', pass: result.security.frameOptions, desc: 'Protects against clickjacking' },
                    { label: 'X-Content-Type-Options', pass: result.security.contentTypeOptions, desc: 'Prevents MIME sniffing' },
                  ].map((sec) => (
                    <div key={sec.label} className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-200 block">{sec.label}</span>
                        <span className="text-[11px] text-slate-500">{sec.desc}</span>
                      </div>
                      {sec.pass ? (
                        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-semibold">PASS</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/30 rounded font-semibold">MISSING</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Performance */}
            {activeTab === 'perf' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <span className="text-slate-500 block">Payload Size</span>
                    <span className="text-sm font-bold text-white font-mono">
                      {(result.performance.contentLengthBytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <span className="text-slate-500 block">HTTP Compression</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">
                      {result.performance.gzipEnabled ? 'ENABLED (gzip/br)' : 'DISABLED'}
                    </span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <span className="text-slate-500 block">DOM Nodes Est.</span>
                    <span className="text-sm font-bold text-white font-mono">{result.performance.domNodeEstimate}</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <span className="text-slate-500 block">Scripts & Styles</span>
                    <span className="text-sm font-bold text-white font-mono">
                      {result.performance.scriptCount} JS / {result.performance.stylesheetCount} CSS
                    </span>
                  </div>
                </div>

                {/* Suggestions */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                  <h4 className="font-bold text-slate-300 uppercase tracking-wider">Performance Recommendations</h4>
                  {result.performance.suggestions.length === 0 ? (
                    <p className="text-emerald-400">Great job! Page load metrics and compression meet performance benchmarks.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {result.performance.suggestions.map((sug, i) => (
                        <li key={i} className="flex items-center gap-2 text-slate-300 bg-slate-900 p-2 rounded">
                          <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{sug}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Links */}
            {activeTab === 'links' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span>Total Hyperlinks Discovered: <strong className="text-white">{result.links.totalLinksFound}</strong></span>
                  <span>Broken Links Sampled: <strong className="text-rose-400">{result.links.brokenLinkCount}</strong></span>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                  <h4 className="font-bold text-slate-300">Sample Checked Links</h4>
                  {result.links.checkedLinks.length === 0 ? (
                    <p className="text-slate-500 italic">No outgoing links sampled.</p>
                  ) : (
                    <div className="space-y-1.5 font-mono">
                      {result.links.checkedLinks.map((link, i) => (
                        <div key={i} className="flex items-center justify-between bg-slate-900 p-2 rounded border border-slate-800">
                          <span className="truncate max-w-md text-slate-300">{link.url}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${link.ok ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                            {link.status} {link.ok ? 'OK' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Headers */}
            {activeTab === 'headers' && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-500">
                      <th className="py-2 pr-4">Header Key</th>
                      <th className="py-2">Header Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(result.responseHeaders).map(([key, value]) => (
                      <tr key={key} className="border-b border-slate-900/60 hover:bg-slate-900/50">
                        <td className="py-1.5 pr-4 text-cyan-400 font-semibold">{key}</td>
                        <td className="py-1.5 text-slate-300 truncate max-w-lg">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB CONTENT: Raw JSON */}
            {activeTab === 'raw' && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-96">
                <pre>{JSON.stringify(result, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
