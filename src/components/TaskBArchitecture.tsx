import React, { useState } from 'react';
import {
  Layers3,
  Server,
  Database,
  ShieldCheck,
  Cpu,
  Zap,
  Activity,
  AlertTriangle,
  GitBranch,
  FileText,
  BarChart2,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

export const TaskBArchitecture: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'diagram' | 'tdrs' | 'failures' | 'ops'>('diagram');

  return (
    <div className="space-y-8">
      {/* Task B Header */}
      <div className="bg-gradient-to-r from-purple-950/60 to-slate-900 border border-purple-500/30 rounded-2xl p-6 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
              <Layers3 className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>TASK B - System Design for Scale</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-full">
                  10,000 Audits / Day
                </span>
              </h2>
              <p className="text-xs text-purple-200/80">
                Architectural blueprint engineered for 500-request bursts, sub-second latency SLAs, failure resiliency, and zero-downtime rollbacks.
              </p>
            </div>
          </div>
        </div>

        {/* SLA Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-mono">
          <div className="bg-slate-950/80 border border-purple-500/20 p-2.5 rounded-xl">
            <span className="text-slate-400 block text-[10px]">Daily Volume</span>
            <span className="text-white font-bold">10,000 Audits</span>
          </div>
          <div className="bg-slate-950/80 border border-purple-500/20 p-2.5 rounded-xl">
            <span className="text-slate-400 block text-[10px]">Burst Concurrency</span>
            <span className="text-purple-300 font-bold">500 Req / sec</span>
          </div>
          <div className="bg-slate-950/80 border border-purple-500/20 p-2.5 rounded-xl">
            <span className="text-slate-400 block text-[10px]">Cached SLA</span>
            <span className="text-emerald-400 font-bold">&lt; 15 ms (p99)</span>
          </div>
          <div className="bg-slate-950/80 border border-purple-500/20 p-2.5 rounded-xl">
            <span className="text-slate-400 block text-[10px]">Fresh Audit SLA</span>
            <span className="text-cyan-400 font-bold">&lt; 2.5 s (p95)</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 pb-3 text-xs font-semibold overflow-x-auto">
        {[
          { id: 'diagram', label: 'Architecture & Visual Flow', icon: Layers3 },
          { id: 'tdrs', label: 'Technology Decisions (TDRs)', icon: Cpu },
          { id: 'failures', label: 'Top 3 Failure Modes', icon: AlertTriangle },
          { id: 'ops', label: 'Observability & Rollback Plan', icon: BarChart2 },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Visual Diagram */}
      {activeTab === 'diagram' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Distributed Cloud Architecture Diagram</h3>

            {/* Visual Node Diagram */}
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 space-y-8 font-mono text-xs">
              {/* Layer 1: Ingress */}
              <div className="flex flex-col items-center">
                <div className="bg-blue-900/40 border border-blue-500/40 px-6 py-3 rounded-xl text-center space-y-1 w-full max-w-md shadow-lg">
                  <span className="font-bold text-blue-300 flex items-center justify-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-400" />
                    Cloudflare WAF / Anycast Edge CDN
                  </span>
                  <span className="text-[10px] text-slate-400 block">DDoS Shield, Edge Rate Limiting, SSL Offloading</span>
                </div>
                <div className="h-6 w-0.5 bg-gradient-to-b from-blue-500 to-purple-500 my-1 animate-pulse" />
              </div>

              {/* Layer 2: ALB & API Service */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-purple-900/30 border border-purple-500/30 p-4 rounded-xl space-y-2">
                  <span className="font-bold text-purple-300 flex items-center gap-2">
                    <Server className="w-4 h-4 text-purple-400" />
                    Stateless API Cluster (K8s)
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Auto-scales 3-15 pods based on CPU/RPS. Handles authentication, validation, L1 cache checks, and task queueing.
                  </p>
                </div>

                <div className="bg-cyan-900/30 border border-cyan-500/30 p-4 rounded-xl space-y-2">
                  <span className="font-bold text-cyan-300 flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-400" />
                    Redis Cluster v7 (L1/L2 Cache + Queue)
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Provides sub-millisecond cache hits for repeat URL audits + BullMQ job queues during 500-request bursts.
                  </p>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <div className="h-6 w-0.5 bg-purple-500 animate-pulse" />
              </div>

              {/* Layer 3: Worker Fleet */}
              <div className="bg-slate-900 border border-purple-500/20 p-5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-300 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-purple-400" />
                    Headless Worker Fleet (Playwright / Chromium Pool)
                  </span>
                  <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 text-[10px] rounded">
                    Pre-warmed Container Pool
                  </span>
                </div>
                <p className="text-slate-400 font-sans text-xs leading-relaxed">
                  Dedicated worker pods pull jobs from Redis queue, render headless Chrome browser instances, extract DOM metrics, security headers, broken links, and stream metrics asynchronously.
                </p>
              </div>

              {/* Layer 4: Persistence */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl space-y-1">
                  <span className="font-bold text-emerald-400 block">PostgreSQL Primary & Replicas</span>
                  <span className="text-[11px] text-slate-400 font-sans block">Stores audit records, user API keys & analytics.</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl space-y-1">
                  <span className="font-bold text-cyan-400 block">Amazon S3 / GCS Storage</span>
                  <span className="text-[11px] text-slate-400 font-sans block">Stores full HTML DOM snapshots & HAR traces.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Technology Decision Records (TDRs) */}
      {activeTab === 'tdrs' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Technology Decision Records & Rejected Alternatives</h3>

          <div className="space-y-4 text-xs">
            {[
              {
                component: 'Task Queue Engine',
                selected: 'BullMQ on Redis Cluster',
                rejected: 'AWS SQS',
                reason: 'BullMQ delivers sub-millisecond job scheduling and atomic deduplication on Redis. SQS adds 50-100ms API latency overhead per request and lacks immediate priority URL deduplication during 500-request bursts.'
              },
              {
                component: 'Headless Audit Fleet',
                selected: 'Pre-Warmed K8s Chromium Pods',
                rejected: 'AWS Lambda Serverless',
                reason: 'Headless Chrome in Lambda suffers severe cold starts (2,000ms - 4,000ms), violating our strict 3.0s SLA. Pre-warmed Kubernetes worker pods execute page audits in < 800ms.'
              },
              {
                component: 'Caching & Rate Limiter',
                selected: 'Redis Cluster v7',
                rejected: 'Memcached',
                reason: 'Memcached lacks native TTL key events, pub/sub signaling, and atomic Lua scripting needed for sliding window rate limiting and queue coordination.'
              },
              {
                component: 'Persistent Storage',
                selected: 'PostgreSQL Cloud SQL',
                rejected: 'MongoDB',
                reason: 'PostgreSQL provides JSONB indexing for flexible audit metadata alongside strict schema relational integrity for billing, user limits, and multi-region read scaling.'
              },
            ].map((tdr) => (
              <div key={tdr.component} className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <span className="font-bold text-white text-sm">{tdr.component}</span>
                  <div className="flex items-center space-x-2 font-mono">
                    <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                      Chosen: {tdr.selected}
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/30">
                      Rejected: {tdr.rejected}
                    </span>
                  </div>
                </div>
                <p className="text-slate-300 leading-relaxed pt-1">{tdr.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Top 3 Failure Modes */}
      {activeTab === 'failures' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Top 3 Failure Modes & Concrete Mitigations</h3>

          <div className="space-y-4 text-xs">
            {[
              {
                title: '1. Headless Browser Memory Leak & Worker OOM Crashes',
                cause: 'Chrome instances accumulate memory leaks across hundreds of page renders during 500-request bursts, triggering Linux OOM Killer.',
                mitigation: 'Recycle Chromium contexts every 50 audits or 500MB memory usage. Enforce Kubernetes pod memory cgroups (768MB limit per worker) with exponential backoff job retries.'
              },
              {
                title: '2. Target Site Tarpitting & Connection Exhaustion',
                cause: 'Malicious or slow target URLs deliberately delay HTTP response bytes, filling worker sockets and blocking queue processing.',
                mitigation: 'Enforce strict socket timeouts: 1.5s TTFB limit, 3s total load cutoff. Terminate response stream after 2MB content. Apply domain circuit breaker if a domain fails 3 consecutive times.'
              },
              {
                title: '3. Redis Connection Pool Spikes during Burst Traffic',
                cause: '500 concurrent incoming API requests exhaust max clients on Redis, throwing connection reset errors.',
                mitigation: 'Deploy Envoy proxy connection pooling in front of Redis. Maintain a 5-second in-memory LRU fallback cache inside API pods to absorb instant duplicate requests before hitting Redis.'
              },
            ].map((f) => (
              <div key={f.title} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-rose-300 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>{f.title}</span>
                </h4>
                <p className="text-slate-300"><strong>Root Cause:</strong> {f.cause}</p>
                <div className="bg-emerald-950/30 border border-emerald-500/20 p-2.5 rounded text-emerald-300">
                  <strong>Engineering Mitigation:</strong> {f.mitigation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Observability & Rollback Plan */}
      {activeTab === 'ops' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Observability & Zero-Downtime Rollback Plan</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-purple-300 uppercase tracking-wider">Prometheus & Grafana Alerting Rules</h4>
              <ul className="space-y-2 text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold font-mono text-[10px]">P1 CRITICAL</span>
                  <span>API Error Rate &gt; 2% over a 3-minute evaluation window.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold font-mono text-[10px]">P1 CRITICAL</span>
                  <span>Worker Queue Backlog &gt; 200 jobs pending for &gt; 60 seconds.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold font-mono text-[10px]">P2 WARNING</span>
                  <span>Redis memory capacity exceeds 80%.</span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-cyan-300 uppercase tracking-wider">Automated Zero-Downtime Rollback</h4>
              <ol className="space-y-2 text-slate-300 list-decimal list-inside leading-relaxed">
                <li>Deploy new image via Argo Rollouts Canary (10% traffic routing).</li>
                <li>Automated metric analysis evaluates HTTP error rate and p95 latency for 5 minutes.</li>
                <li>If error rate exceeds 0.5% or p95 latency &gt; 3,500ms, Argo automatically aborts deploy and reverts 100% traffic to previous revision within 5 seconds.</li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
