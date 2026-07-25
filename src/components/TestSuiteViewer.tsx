import React, { useState, useEffect } from 'react';
import {
  TestTube2,
  CheckCircle2,
  XCircle,
  Play,
  RefreshCw,
  GitBranch,
  Code2,
  FileCode,
  ShieldCheck,
  Terminal
} from 'lucide-react';
import { TestSuiteRunResult, TestCaseResult } from '../types';

export const TestSuiteViewer: React.FC = () => {
  const [testRun, setTestRun] = useState<TestSuiteRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<'results' | 'testcode' | 'ciworkflow'>('results');

  const runSuite = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/v1/test/run');
      const data = await res.json();
      setTestRun(data as TestSuiteRunResult);
    } catch (err) {
      console.error(err);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runSuite();
  }, []);

  const testCode = `import { auditEngine } from '../src/services/auditEngine';

// Automated Test Suite for Page Pulse
async function runTests() {
  // 1. Validation Tests
  const v1 = auditEngine.validateAndNormalizeUrl('');
  console.assert(!v1.valid, 'Empty URL must fail');

  const v2 = auditEngine.validateAndNormalizeUrl('example.com');
  console.assert(v2.normalizedUrl === 'https://example.com/', 'Must auto-prepend https://');

  // 2. SSRF Guard
  const v3 = auditEngine.validateAndNormalizeUrl('http://127.0.0.1:8080');
  console.assert(!v3.valid, 'SSRF must block loopback IP');

  // 3. Caching & Timeout Tests
  const r1 = await auditEngine.performAudit({ url: 'https://example.com' }, 't1', '10.0.0.1');
  console.assert(!r1.cached, 'Initial fetch must be Cache MISS');

  const r2 = await auditEngine.performAudit({ url: 'https://example.com' }, 't2', '10.0.0.1');
  console.assert(r2.cached, 'Repeat fetch must be Cache HIT');
}
runTests();`;

  const ciYaml = `name: Page Pulse CI Pipeline

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18.x, 20.x, 22.x]

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
          cache: 'npm'
      - run: npm ci || npm install
      - run: npm run lint
      - run: npm test
      - run: npm run build`;

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <TestTube2 className="w-6 h-6 text-cyan-400" />
            <span>Automated Test Suite & GitHub Actions CI</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Validates input validation, SSRF protection, request timeouts, concurrency safety, caching, and rate limiting.
          </p>
        </div>

        <button
          onClick={runSuite}
          disabled={running}
          className="px-5 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
          <span>{running ? 'Executing Tests...' : 'Run Test Suite Now'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 pb-3 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('results')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
            activeTab === 'results' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>Live Test Results</span>
        </button>

        <button
          onClick={() => setActiveTab('testcode')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
            activeTab === 'testcode' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:bg-slate-800'
          }`}
        >
          <FileCode className="w-4 h-4" />
          <span>tests/audit.test.ts</span>
        </button>

        <button
          onClick={() => setActiveTab('ciworkflow')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
            activeTab === 'ciworkflow' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:bg-slate-800'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>.github/workflows/ci.yml</span>
        </button>
      </div>

      {/* TAB 1: Test Results */}
      {activeTab === 'results' && (
        <div className="space-y-6">
          {testRun && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{testRun.passedCount} Passed</span>
                  </div>
                  {testRun.failedCount > 0 && (
                    <div className="flex items-center space-x-2 text-rose-400 font-bold text-sm">
                      <XCircle className="w-5 h-5" />
                      <span>{testRun.failedCount} Failed</span>
                    </div>
                  )}
                  <span className="text-xs text-slate-500 font-mono">Total: {testRun.totalCount} tests</span>
                </div>

                <div className="text-xs font-mono text-slate-400">
                  <span>Duration: <strong className="text-cyan-400">{testRun.totalDurationMs} ms</strong></span>
                  <span className="ml-4">Executed: {new Date(testRun.executedAt).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Test Case List */}
              <div className="space-y-3">
                {testRun.results.map((tc) => (
                  <div
                    key={tc.id}
                    className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      {tc.passed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-400">{tc.id}</span>
                          <span className="font-bold text-sm text-white">{tc.name}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{tc.message}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 text-xs font-mono">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold text-[10px]">
                        {tc.category}
                      </span>
                      <span className="text-slate-400">{tc.durationMs}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Test Code */}
      {activeTab === 'testcode' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-400">tests/audit.test.ts</span>
            <span className="text-xs text-slate-500">Run locally with: npm test</span>
          </div>
          <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed">
            {testCode}
          </pre>
        </div>
      )}

      {/* TAB 3: CI Workflow */}
      {activeTab === 'ciworkflow' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-400">.github/workflows/ci.yml</span>
            <span className="text-xs text-slate-500">Triggers on: push & pull_request</span>
          </div>
          <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed">
            {ciYaml}
          </pre>
        </div>
      )}
    </div>
  );
};
