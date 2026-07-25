import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Database,
  Trash2,
  RefreshCw,
  Clock,
  Zap,
  Activity,
  Sliders,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';
import { SystemMetrics, SystemLogEntry } from '../types';

export const MetricsAndLogs: React.FC = () => {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [logs, setLogs] = useState<SystemLogEntry[]>([]);
  const [logFilter, setLogFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cacheWindow, setCacheWindow] = useState(300);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    try {
      const [mRes, lRes] = await Promise.all([
        fetch('/api/v1/metrics'),
        fetch('/api/v1/logs')
      ]);
      const mData = await mRes.json();
      const lData = await lRes.json();

      setMetrics(mData);
      setLogs(lData);
      if (mData.cacheWindowSeconds !== undefined) {
        setCacheWindow(mData.cacheWindowSeconds);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleClearCache = async () => {
    setLoading(true);
    try {
      await fetch('/api/v1/cache/clear', { method: 'POST' });
      await fetchData();
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCacheWindow = async (seconds: number) => {
    setCacheWindow(seconds);
    await fetch('/api/v1/cache/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ windowSeconds: seconds })
    });
    await fetchData();
  };

  const filteredLogs = logs.filter((l) => {
    if (logFilter !== 'ALL' && l.level !== logFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        l.requestId.toLowerCase().includes(q) ||
        l.url.toLowerCase().includes(q) ||
        l.message.toLowerCase().includes(q) ||
        l.clientIp.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Total Audits</span>
            <div className="text-xl font-bold text-white font-mono">{metrics.totalAuditsPerformed}</div>
            <span className="text-[10px] text-slate-500">Since server start</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Cache Hit Ratio</span>
            <div className="text-xl font-bold text-cyan-400 font-mono">{metrics.cacheHitRatioPercent}%</div>
            <span className="text-[10px] text-slate-500">{metrics.cacheHits} Hits / {metrics.cacheMisses} Misses</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Avg Audit Latency</span>
            <div className="text-xl font-bold text-emerald-400 font-mono">{metrics.avgAuditDurationMs} ms</div>
            <span className="text-[10px] text-slate-500">Full fetch & render time</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Active Concurrency</span>
            <div className="text-xl font-bold text-purple-400 font-mono">
              {metrics.activeConcurrencyCount} / {metrics.maxConcurrencyLimit}
            </div>
            <span className="text-[10px] text-slate-500">Max parallel worker limit</span>
          </div>
        </div>
      )}

      {/* Cache Config Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Database className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-sm font-bold text-white">Cache TTL Window & Management</h3>
            <p className="text-xs text-slate-400">Configure cache window in seconds or flush active cache memory.</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-1.5 bg-slate-950 p-2 rounded-xl border border-slate-800">
            <span className="text-slate-400">TTL Window:</span>
            <select
              value={cacheWindow}
              onChange={(e) => handleUpdateCacheWindow(Number(e.target.value))}
              className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-cyan-400 font-bold focus:outline-none"
            >
              <option value={60}>60s (1 min)</option>
              <option value={300}>300s (5 min)</option>
              <option value={1800}>1800s (30 min)</option>
              <option value={3600}>3600s (1 hour)</option>
            </select>
          </div>

          <button
            onClick={handleClearCache}
            disabled={loading}
            className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Cache</span>
          </button>
        </div>
      </div>

      {/* Structured Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span>Structured System Logs & Correlation IDs</span>
          </h3>

          {/* Filters */}
          <div className="flex items-center space-x-2 text-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search request ID, URL, IP..."
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-200 placeholder-slate-500 focus:outline-none"
            />

            <select
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-slate-300 rounded-xl px-2.5 py-1.5 focus:outline-none"
            >
              <option value="ALL">All Levels</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>
        </div>

        {/* Logs List */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto max-h-96 text-xs font-mono">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 bg-slate-900/80 sticky top-0">
                <th className="p-3">Timestamp</th>
                <th className="p-3">Level</th>
                <th className="p-3">Request ID</th>
                <th className="p-3">Client IP</th>
                <th className="p-3">Target URL</th>
                <th className="p-3">Cache</th>
                <th className="p-3">Latency</th>
                <th className="p-3">Message</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-500 italic">
                    No log records matching filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-900/80 hover:bg-slate-900/50 transition-colors">
                    <td className="p-2.5 text-slate-400 whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td className="p-2.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          log.level === 'INFO'
                            ? 'bg-blue-500/10 text-blue-400'
                            : log.level === 'WARN'
                            ? 'bg-amber-500/10 text-amber-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {log.level}
                      </span>
                    </td>
                    <td className="p-2.5 text-cyan-400 font-bold whitespace-nowrap">{log.requestId}</td>
                    <td className="p-2.5 text-slate-400">{log.clientIp}</td>
                    <td className="p-2.5 text-slate-300 truncate max-w-xs">{log.url || 'N/A'}</td>
                    <td className="p-2.5">
                      <span className="text-slate-400">{log.cacheStatus}</span>
                    </td>
                    <td className="p-2.5 text-emerald-400">{log.durationMs ? `${log.durationMs}ms` : '-'}</td>
                    <td className="p-2.5 text-slate-300 truncate max-w-sm">{log.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
