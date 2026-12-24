import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BookmarkPlus,
  GitCompare,
  Lightbulb,
  Loader2,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import { calculateCostLocal } from '../lib/cloudEngine';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { ScoreRing } from '../components/ScoreRing';
import { formatCurrency } from '../lib/utils';
import type { CostRequest, DatabaseTier, ServiceModelName } from '../types';

const DEFAULT_INPUT: CostRequest = {
  scenario_name: 'Production Web API',
  service_model: 'PaaS',
  monthly_active_users: 8000,
  vcpu_cores: 2,
  ram_gb: 4,
  storage_gb: 120,
  database_gb: 30,
  database_tier: 'standard',
  bandwidth_gb: 220,
  monthly_budget: 200,
  monthly_growth_pct: 12,
};

const PIE_COLORS = ['#00D9FF', '#8B5CF6', '#F59E0B', '#10B981', '#38BDF8'];

export function CostCalculatorPage() {
  const [input, setInput] = useState<CostRequest>(DEFAULT_INPUT);
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [saving, setSaving] = useState(false);
  const [scenarioA, setScenarioA] = useState<{ label: string; monthly: number; annual: number; model: string } | null>(null);
  const [scenarioB, setScenarioB] = useState<{ label: string; monthly: number; annual: number; model: string } | null>(null);

  const { isAuthenticated, setLatestCost } = useAuth();
  const { toast } = useToast();

  // Instantaneous 60fps local calculation mirroring backend/app/engine/cost_calculator.py
  const estimate = useMemo(() => calculateCostLocal(input), [input]);

  useEffect(() => {
    setLatestCost(estimate);
  }, [estimate, setLatestCost]);

  const set = <K extends keyof CostRequest>(key: K, val: CostRequest[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      toast('Sign in to save scenarios to your database history.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const saved = await api.calculateCost({ ...input, save_to_history: true });
      setLatestCost(saved);
      toast(`Saved "${saved.scenario_name}" to history.`, 'success');
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to save estimate.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const budgetColor =
    estimate.budget_status === 'over_budget'
      ? '#F43F5E'
      : estimate.budget_status === 'near_limit'
        ? '#F59E0B'
        : '#10B981';

  const displayedTotal = period === 'monthly' ? estimate.monthly_total : estimate.annual_total;
  const displayedBudget = period === 'monthly' ? estimate.monthly_budget : estimate.monthly_budget * 12;
  const budgetCrossing = estimate.growth_projection.find((p) => p.exceeds_budget);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
            What-If Simulator · Budget Radar · Scale Predictor
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            Cloud Cost Calculator
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time illustrative expenditure estimates across AWS, Microsoft Azure, and Google Cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101827] p-1">
            {(['monthly', 'annual'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                  period === p
                    ? 'bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setInput(DEFAULT_INPUT)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:border-cyan-500/40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-4 py-2 text-xs font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
            Save Scenario
          </button>
        </div>
      </div>

      {/* Prominent Sample Pricing Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
        <div>
          <strong>Illustrative Sample Pricing:</strong> {estimate.pricing_notice}{' '}
          <span className="opacity-80">{estimate.assumptions_source}</span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Controls Panel */}
        <div className="xl:col-span-4 glass-panel p-5 space-y-4">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Workload Parameters
          </h2>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Scenario Name
            </label>
            <input
              value={input.scenario_name}
              onChange={(e) => set('scenario_name', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Service Model
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['IaaS', 'PaaS', 'SaaS'] as ServiceModelName[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => set('service_model', m)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-all ${
                    input.service_model === m
                      ? 'border-[#00D9FF] bg-cyan-500/15 text-cyan-700 dark:text-[#00D9FF]'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {(
            [
              ['monthly_active_users', 'Monthly Active Users', 100, 100000, 100, ''],
              ['vcpu_cores', 'Compute vCPU Cores', 0.5, 32, 0.5, ' vCPU'],
              ['ram_gb', 'Memory (RAM)', 1, 128, 1, ' GB'],
              ['storage_gb', 'Object/Block Storage', 10, 2000, 10, ' GB'],
              ['database_gb', 'Database Storage', 0, 500, 5, ' GB'],
              ['bandwidth_gb', 'Outbound Bandwidth', 0, 2000, 10, ' GB'],
              ['monthly_budget', 'Monthly Budget', 0, 2500, 10, ' USD'],
              ['monthly_growth_pct', 'Monthly Growth Rate', 0, 40, 1, '%'],
            ] as [
              keyof Pick<
                CostRequest,
                | 'monthly_active_users'
                | 'vcpu_cores'
                | 'ram_gb'
                | 'storage_gb'
                | 'database_gb'
                | 'bandwidth_gb'
                | 'monthly_budget'
                | 'monthly_growth_pct'
              >,
              string,
              number,
              number,
              number,
              string,
            ][]
          ).map(([key, label, min, max, step, unit]) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium">
                <span className="text-slate-600 dark:text-slate-300">{label}</span>
                <span className="font-bold text-cyan-600 dark:text-[#00D9FF]">
                  {Number(input[key]).toLocaleString()}
                  {unit}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={Number(input[key])}
                onChange={(e) => set(key, Number(e.target.value))}
                className="cw-slider w-full"
              />
            </div>
          ))}

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Database Tier
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['none', 'shared', 'standard', 'ha'] as DatabaseTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => set('database_tier', tier)}
                  className={`rounded-lg border py-1.5 text-[11px] font-semibold uppercase ${
                    input.database_tier === tier
                      ? 'border-[#8B5CF6] bg-violet-500/15 text-violet-600 dark:text-violet-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          {/* Scenario A vs B snapshot buttons */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setScenarioA({
                  label: `${input.scenario_name} (${input.service_model})`,
                  monthly: estimate.monthly_total,
                  annual: estimate.annual_total,
                  model: input.service_model,
                });
                toast('Pinned as Scenario A for comparison.', 'info');
              }}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 text-[11px] font-semibold hover:border-cyan-500/50"
            >
              Pin Scenario A
            </button>
            <button
              type="button"
              onClick={() => {
                setScenarioB({
                  label: `${input.scenario_name} (${input.service_model})`,
                  monthly: estimate.monthly_total,
                  annual: estimate.annual_total,
                  model: input.service_model,
                });
                toast('Pinned as Scenario B for comparison.', 'info');
              }}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 text-[11px] font-semibold hover:border-violet-500/50"
            >
              Pin Scenario B
            </button>
          </div>
        </div>

        {/* Visualizations */}
        <div className="xl:col-span-8 space-y-5">
          {/* Top KPI & Budget Radar */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-panel p-5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Estimated {period === 'monthly' ? 'Monthly' : 'Annual'} Cost
              </p>
              <div className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={displayedTotal} prefix="$" decimals={2} />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {period === 'monthly'
                  ? `${formatCurrency(estimate.annual_total, 2)}/yr projected`
                  : `${formatCurrency(estimate.monthly_total, 2)}/mo equivalent`}
              </p>
            </div>

            <div className="glass-panel p-5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Budget Threshold
              </p>
              <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {displayedBudget > 0 ? formatCurrency(displayedBudget, 0) : 'No limit set'}
              </div>
              <p className="mt-1 text-[11px] font-semibold" style={{ color: budgetColor }}>
                {estimate.budget_status === 'over_budget'
                  ? 'Over Budget — optimize resources'
                  : estimate.budget_status === 'near_limit'
                    ? 'Near Limit — monitor growth'
                    : estimate.budget_status === 'under_budget'
                      ? 'Within Budget'
                      : 'Set a budget slider to track'}
              </p>
            </div>

            <div className="glass-panel p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Budget Radar
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Utilization Gauge
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Model hint: {estimate.suggested_model_hint}</p>
              </div>
              <ScoreRing
                percentage={Math.min(100, estimate.budget_utilization_pct)}
                color={budgetColor}
                size={84}
                label={estimate.budget_utilization_pct > 100 ? `${Math.round(estimate.budget_utilization_pct)}%` : 'used'}
              />
            </div>
          </div>

          {/* Scenario A vs B Side-by-Side Comparison */}
          {(scenarioA || scenarioB) && (
            <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4 border-violet-500/35">
              <div className="flex items-center gap-2 text-xs font-bold text-violet-500">
                <GitCompare className="h-4 w-4" /> Scenario Comparison
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <div className="rounded-lg bg-slate-100 dark:bg-[#070B14] px-3 py-1.5">
                  <span className="text-slate-400">A: </span>
                  <strong>{scenarioA ? `${scenarioA.label} — ${formatCurrency(scenarioA.monthly, 2)}/mo` : 'Not pinned'}</strong>
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-[#070B14] px-3 py-1.5">
                  <span className="text-slate-400">B: </span>
                  <strong>{scenarioB ? `${scenarioB.label} — ${formatCurrency(scenarioB.monthly, 2)}/mo` : 'Not pinned'}</strong>
                </div>
                {scenarioA && scenarioB && (
                  <div className="rounded-lg bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-500">
                    Δ {formatCurrency(Math.abs(scenarioA.monthly - scenarioB.monthly), 2)}/mo
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Breakdown Donut + AWS/Azure/GCP Comparison */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="glass-panel p-5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-3">
                Cost Breakdown
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={estimate.breakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {estimate.breakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => formatCurrency(val, 2)}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel p-5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1">
                AWS vs Azure vs Google Cloud
              </h3>
              <p className="text-[10px] text-amber-500 mb-2">
                Illustrative relative index (1.00× / 1.04× / 0.96×)
              </p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={estimate.provider_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis
                      dataKey="provider"
                      interval={0}
                      tickFormatter={(v: string) => (v === 'Microsoft Azure' ? 'Azure' : v)}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [formatCurrency(val, 2), period === 'monthly' ? 'Est./mo' : 'Est./yr']}
                    />
                    <Bar
                      dataKey={period === 'monthly' ? 'monthly_total' : 'annual_total'}
                      radius={[8, 8, 0, 0]}
                    >
                      <Cell fill="#00D9FF" />
                      <Cell fill="#8B5CF6" />
                      <Cell fill="#10B981" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 12-Month Scale Predictor */}
          <div className="glass-panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#00D9FF]" />
                  12-Month Scale Predictor ({input.monthly_growth_pct}% monthly user growth)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Projected estimates only (infra scales sub-linearly with elasticity 0.65). Not guaranteed future pricing.
                </p>
              </div>
              {budgetCrossing && (
                <span className="rounded-full bg-rose-500/15 px-3 py-1 text-[11px] font-bold text-rose-400">
                  Budget crossed at Month {budgetCrossing.month}
                </span>
              )}
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={estimate.growth_projection}>
                  <defs>
                    <linearGradient id="scaleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(val: number, name: string) =>
                      name === 'estimated_cost' ? [formatCurrency(val, 2), 'Est. Monthly Cost'] : [val, name]
                    }
                  />
                  {input.monthly_budget > 0 && (
                    <ReferenceLine
                      y={input.monthly_budget}
                      stroke="#F43F5E"
                      strokeDasharray="5 5"
                      label={{ value: 'Budget', fill: '#F43F5E', fontSize: 10, position: 'right' }}
                    />
                  )}
                  <Area type="monotone" dataKey="estimated_cost" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#scaleGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Optimization Suggestions */}
          <div className="glass-panel p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Lightbulb className="h-4 w-4 text-amber-400" /> Cost Optimization Suggestions
            </h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              {estimate.optimization_suggestions.map((tip, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14]/60 px-3.5 py-2.5 leading-relaxed"
                >
                  • {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
