import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Calculator,
  Compass,
  FileText,
  Layers,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { formatCurrency, formatDate } from '../lib/utils';
import type { DashboardSummary } from '../types';

const MODEL_COLORS: Record<string, string> = {
  IaaS: '#8B5CF6',
  PaaS: '#00D9FF',
  SaaS: '#10B981',
};

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .dashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/80" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800/80" />
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800/80" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="glass-panel p-8 text-center">
        <p className="text-sm text-rose-500 font-medium">{error || 'Unable to load dashboard.'}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-white dark:text-[#070B14]"
        >
          Retry
        </button>
      </div>
    );
  }

  const isEmpty = summary.total_recommendations === 0 && summary.total_cost_estimates === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
            Workspace Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            Welcome, {user?.full_name || 'Cloud Architect'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            All metrics below come strictly from your saved account records — no fabricated analytics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/recommend"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-4 py-2 text-xs font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 transition-opacity"
          >
            <Compass className="h-3.5 w-3.5" /> New Cloud DNA
          </Link>
          <Link
            to="/calculator"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:border-cyan-500/50 transition-colors"
          >
            <Calculator className="h-3.5 w-3.5" /> Cost Simulator
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Saved Recommendations</span>
            <Compass className="h-4 w-4 text-[#00D9FF]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
            <AnimatedCounter value={summary.total_recommendations} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Latest match:{' '}
            <strong className="text-cyan-600 dark:text-[#00D9FF]">
              {summary.latest_recommended_model || 'None yet'}
            </strong>
          </p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Avg. Est. Monthly Cost</span>
            <TrendingUp className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
            <AnimatedCounter value={summary.average_monthly_cost} prefix="$" decimals={0} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Illustrative USD across saved scenarios</p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Cost Scenarios</span>
            <Calculator className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
            <AnimatedCounter value={summary.total_cost_estimates} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Ready to compare side-by-side</p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Generated Reports</span>
            <FileText className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
            <AnimatedCounter value={summary.total_reports} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">HTML, Markdown & JSON exports</p>
        </div>
      </div>

      {isEmpty ? (
        <div className="gradient-border-card">
          <div className="gradient-border-inner p-8 text-center">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-[#00D9FF]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Your CloudWise workspace is ready
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              No saved analyses yet. Run the Cloud DNA Profiler or save a Cost Simulator scenario to populate live charts and reports.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/recommend"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-5 py-2.5 text-xs font-bold text-white dark:text-[#070B14]"
              >
                Launch Cloud DNA Profiler <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/calculator"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-xs font-semibold"
              >
                Try Cost Simulator
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Cost Trend Chart */}
          <div className="glass-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Saved Scenario Cost Trend
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Illustrative monthly USD across your recent estimates
                </p>
              </div>
              <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-500">
                Sample Rates
              </span>
            </div>
            {summary.cost_trend.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                Save a cost estimate to view trend visualization.
              </div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary.cost_trend}>
                    <defs>
                      <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00D9FF" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#00D9FF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [formatCurrency(val, 2), 'Monthly']}
                    />
                    <Area
                      type="monotone"
                      dataKey="monthly_total"
                      stroke="#00D9FF"
                      strokeWidth={2.5}
                      fill="url(#costGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Model Distribution */}
          <div className="glass-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Cloud Model Distribution
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Count of recommended models in your saved history
                </p>
              </div>
              <Layers className="h-4 w-4 text-violet-400" />
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.model_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="model" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {summary.model_distribution.map((entry) => (
                      <Cell key={entry.model} fill={MODEL_COLORS[entry.model] || '#00D9FF'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent Recommendations */}
      {summary.recent_recommendations.length > 0 && (
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Cloud DNA Recommendations
            </h2>
            <Link to="/history" className="text-xs font-semibold text-cyan-600 dark:text-[#00D9FF] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {summary.recent_recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14]/60 p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-[#070B14]"
                      style={{ backgroundColor: MODEL_COLORS[rec.recommended_model] || '#00D9FF' }}
                    >
                      {rec.recommended_model}
                    </span>
                    <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                      {rec.project_name}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDate(rec.created_at)} · Est. {formatCurrency(rec.estimated_monthly_cost)}/mo (sample)
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-lg font-bold text-cyan-600 dark:text-[#00D9FF]">
                    {rec.confidence_score}%
                  </div>
                  <div className="text-[10px] text-slate-400">match</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
