import React from 'react';
import { ShieldCheck, ExternalLink, Activity, Github } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 bg-slate-950 border-t border-slate-800 text-slate-400 text-xs py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand & Mission */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <span className="text-slate-200 font-bold text-sm block">Page Pulse URL Audit Service</span>
            <span className="text-slate-500 text-[11px]">Production REST API & Scaled Microservice Architecture</span>
          </div>
        </div>

        {/* Required Credit Line */}
        <div className="flex items-center space-x-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800">
          <span className="text-slate-300">Built for</span>
          <a
            href="https://digitalheroesco.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:text-cyan-300 font-bold underline underline-offset-4 flex items-center gap-1 transition-colors"
          >
            Digital Heroes Training Task
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Metadata */}
        <div className="text-slate-500 text-[11px] text-right font-mono">
          <span>Task A & Task B Completed</span>
          <span className="block text-slate-600">RFC 7807 • Rate Limited • CI Pipeline</span>
        </div>
      </div>
    </footer>
  );
};
