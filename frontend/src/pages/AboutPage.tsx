import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Cloud, Database, GitBranch, ShieldCheck, Server } from 'lucide-react';
import { api, API_BASE_URL } from '../lib/api';
import { ASSUMPTIONS_SOURCE, PRICING_NOTICE } from '../lib/cloudEngine';
import type { HealthResponse } from '../types';

export function AboutPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((err) => setHealthError(err.message));
  }, []);

  const stack = [
    { layer: 'Frontend Hosting', tech: 'React + TypeScript + Vite on Vercel (Hobby Free)', icon: Cloud, note: 'No credit card required; non-commercial use' },
    { layer: 'Backend REST API', tech: 'Python FastAPI on Render (Free Web Service)', icon: Server, note: 'Spins down after 15 min idle (~50s cold start)' },
    { layer: 'Database & Auth', tech: 'Supabase PostgreSQL + Auth + Storage (Free Tier)', icon: Database, note: '500 MB DB; pauses after 7 days complete inactivity' },
    { layer: 'Version Control', tech: 'Public GitHub Repository', icon: GitBranch, note: 'Auto-deploys Vercel & Render; provides commit SHA' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
          Cloud Hackathon 2026 · Problem 2
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
          About CloudWise
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Course: Fundamental Cloud Computing (25VA302) · Department: CSE 2 · Submission Deadline: 27 Dec 2026, 10:00 AM IST
        </p>
      </div>

      {/* Live /health endpoint status */}
      <div className="gradient-border-card">
        <div className="gradient-border-inner p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Activity className="h-4 w-4 text-emerald-400" /> Live Backend Health Check
            </h2>
            <code className="rounded-lg bg-slate-100 dark:bg-[#070B14] px-2.5 py-1 text-[11px] text-cyan-600 dark:text-[#00D9FF]">
              GET {API_BASE_URL || ''}/health
            </code>
          </div>
          {health ? (
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-emerald-300 font-mono">
              {JSON.stringify(health, null, 2)}
            </pre>
          ) : (
            <p className="text-xs text-rose-400">{healthError || 'Checking backend health…'}</p>
          )}
        </div>
      </div>

      {/* CloudWise's Own Deployed Stack */}
      <div className="glass-panel p-5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
          CloudWise Deployed Architecture (Free-Tier Verified)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {stack.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.layer}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14]/70 p-4 flex gap-3"
              >
                <div className="h-9 w-9 shrink-0 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-[#00D9FF] flex items-center justify-center">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.layer}
                  </div>
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {item.tech}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.note}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Concepts & Assumptions */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass-panel p-5 space-y-2.5">
          <h2 className="font-display text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Cloud Concepts Demonstrated
          </h2>
          {[
            'IaaS vs PaaS vs SaaS service models & shared responsibility',
            'Stateless REST API architecture & CORS configuration',
            'Multi-tenant security via JWT auth & Row Level Security (RLS)',
            'Managed PostgreSQL (DBaaS) & private object storage buckets',
            'Git-driven CI/CD deployments & live health monitoring',
            'Cloud FinOps fundamentals: elasticity, egress, right-sizing',
          ].map((c) => (
            <div key={c} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{c}</span>
            </div>
          ))}
        </div>

        <div className="glass-panel p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Pricing Assumptions & AI Disclosure
          </h2>
          <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
            {PRICING_NOTICE}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {ASSUMPTIONS_SOURCE}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-3">
            <strong>AI Assistance Disclosure:</strong> Portions of the CloudWise source code, UI scaffolding, tests, and documentation were drafted with AI coding assistance and reviewed for clarity, accuracy, and hackathon compliance. The running app uses <strong>zero paid AI APIs</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
