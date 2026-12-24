import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { ScoreRing } from '../components/ScoreRing';
import { formatCurrency } from '../lib/utils';
import type {
  ApplicationType,
  ExpertiseLevel,
  Level3,
  RecommendRequest,
  RecommendResponse,
  TrafficPattern,
} from '../types';

const ArchitectureCanvas = lazy(() =>
  import('../components/ArchitectureCanvas').then((m) => ({ default: m.ArchitectureCanvas }))
);

const APP_TYPES: { id: ApplicationType; label: string; desc: string }[] = [
  { id: 'web_app', label: 'Web Application', desc: 'Full-stack portals, dashboards, SaaS UI' },
  { id: 'mobile_backend', label: 'Mobile / REST API', desc: 'Backend APIs, webhooks, real-time apps' },
  { id: 'ecommerce', label: 'E-Commerce Store', desc: 'Catalog, cart, checkout & orders' },
  { id: 'saas_business', label: 'Business Software', desc: 'CRM, billing, workflows & teams' },
  { id: 'data_analytics', label: 'Data Analytics', desc: 'ETL pipelines, BI & warehousing' },
  { id: 'ai_ml', label: 'AI / ML Workloads', desc: 'Model training, GPU inference, notebooks' },
  { id: 'microservices', label: 'Microservices', desc: 'Kubernetes, custom VPCs, containers' },
  { id: 'internal_tool', label: 'Internal Team Tool', desc: 'Docs, tracking, ops & HR workflows' },
];

const DEFAULT_FORM: RecommendRequest = {
  project_name: 'Student Hackathon Platform',
  application_type: 'web_app',
  expected_users: 5000,
  monthly_budget: 150,
  technical_expertise: 'intermediate',
  storage_gb: 80,
  expected_traffic: 'bursty',
  scalability_requirement: 'medium',
  infrastructure_control: 'medium',
  security_requirement: 'medium',
  save_to_history: true,
};

const MODEL_ACCENT: Record<string, string> = {
  IaaS: '#8B5CF6',
  PaaS: '#00D9FF',
  SaaS: '#10B981',
};

export function RecommendWizardPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RecommendRequest>(DEFAULT_FORM);
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  const { isAuthenticated, setLatestRecommendation } = useAuth();
  const { toast } = useToast();

  const update = <K extends keyof RecommendRequest>(key: K, value: RecommendRequest[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (form.project_name.trim().length < 2) {
      toast('Please enter a project name (at least 2 characters).', 'warning');
      setStep(0);
      return;
    }
    setLoading(true);
    try {
      const res = await api.recommend({
        ...form,
        project_name: form.project_name.trim(),
        save_to_history: isAuthenticated,
      });
      setResult(res);
      setLatestRecommendation(res);
      setExpandedModel(res.recommended_model);
      toast(
        res.saved
          ? `Cloud DNA complete — ${res.recommended_model} saved to history.`
          : `Cloud DNA complete — ${res.recommended_model} is your top match!`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Recommendation failed.';
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const steps = ['Workload', 'Scale & Budget', 'Preferences'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
            Cloud DNA Profiler & Match Engine
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            Find Your Optimal Cloud Service Model
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Transparent rule-based scoring across 9 parameters — zero paid AI APIs or random values.
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setStep(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:border-cyan-500/50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Run New Profile
          </button>
        )}
      </div>

      {/* Wizard */}
      {!result && (
        <div className="glass-panel p-5 sm:p-7">
          {/* Animated Progress Indicator */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-2">
              {steps.map((s, idx) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
                    idx === step
                      ? 'text-cyan-600 dark:text-[#00D9FF]'
                      : idx < step
                        ? 'text-emerald-500'
                        : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold ${
                      idx === step
                        ? 'border-cyan-500 bg-cyan-500/15'
                        : idx < step
                          ? 'border-emerald-500 bg-emerald-500/15'
                          : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="hidden sm:inline">{s}</span>
                </button>
              ))}
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#00D9FF] to-[#8B5CF6]"
                animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
                transition={{ duration: 0.25 }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Project / Workload Name
                  </label>
                  <input
                    value={form.project_name}
                    onChange={(e) => update('project_name', e.target.value)}
                    placeholder="e.g., Campus Event Portal"
                    className="w-full max-w-md rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Application Type
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {APP_TYPES.map((app) => {
                      const active = form.application_type === app.id;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => update('application_type', app.id)}
                          className={`rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#00D9FF] bg-cyan-500/10 shadow-glow'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14]/60 hover:border-cyan-500/40'
                          }`}
                        >
                          <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {app.label}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {app.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="grid gap-6 md:grid-cols-2"
              >
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Expected Monthly Users</span>
                    <span className="text-cyan-600 dark:text-[#00D9FF]">
                      {form.expected_users.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={500000}
                    step={50}
                    value={form.expected_users}
                    onChange={(e) => update('expected_users', Number(e.target.value))}
                    className="cw-slider w-full"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>50</span>
                    <span>10k</span>
                    <span>100k</span>
                    <span>500k</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Monthly Budget (USD)</span>
                    <span className="text-emerald-500">
                      ${form.monthly_budget.toLocaleString()}/mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3000}
                    step={10}
                    value={form.monthly_budget}
                    onChange={(e) => update('monthly_budget', Number(e.target.value))}
                    className="cw-slider w-full"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>$0 (Free tier)</span>
                    <span>$500</span>
                    <span>$1,500</span>
                    <span>$3,000</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Storage Requirement (GB)</span>
                    <span className="text-violet-400">{form.storage_gb} GB</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={5000}
                    step={5}
                    value={form.storage_gb}
                    onChange={(e) => update('storage_gb', Number(e.target.value))}
                    className="cw-slider w-full"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">Expected Traffic Pattern</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['steady', 'Steady'],
                        ['bursty', 'Bursty Spikes'],
                        ['unpredictable', 'Unpredictable'],
                        ['global_high', 'Global High-Vol'],
                      ] as [TrafficPattern, string][]
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => update('expected_traffic', val)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          form.expected_traffic === val
                            ? 'border-[#00D9FF] bg-cyan-500/12 text-cyan-700 dark:text-[#00D9FF]'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="grid gap-5 md:grid-cols-2"
              >
                <div>
                  <label className="mb-2 block text-xs font-semibold">Team Technical Expertise</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['beginner', 'intermediate', 'advanced'] as ExpertiseLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => update('technical_expertise', lvl)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize transition-all ${
                          form.technical_expertise === lvl
                            ? 'border-[#00D9FF] bg-cyan-500/12 text-cyan-700 dark:text-[#00D9FF]'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {(
                  [
                    ['scalability_requirement', 'Scalability Requirement'],
                    ['infrastructure_control', 'Infrastructure Control Need'],
                    ['security_requirement', 'Security & Compliance Level'],
                  ] as [keyof Pick<RecommendRequest, 'scalability_requirement' | 'infrastructure_control' | 'security_requirement'>, string][]
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="mb-2 block text-xs font-semibold">{label}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['low', 'medium', 'high'] as Level3[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => update(field, lvl)}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize transition-all ${
                            form[field] === lvl
                              ? 'border-[#8B5CF6] bg-violet-500/15 text-violet-600 dark:text-violet-300'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-5">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-5 py-2 text-xs font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90"
              >
                Next Step <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00D9FF] to-[#8B5CF6] px-6 py-2.5 text-xs font-bold text-[#070B14] shadow-glow hover:opacity-95 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Generate Cloud DNA & Match
              </button>
            )}
          </div>
          {!isAuthenticated && (
            <p className="mt-3 text-center text-[11px] text-slate-400">
              Tip: <Link to="/auth" className="text-cyan-600 dark:text-[#00D9FF] underline">Sign in</Link> to automatically save this profile to your account history and generate reports.
            </p>
          )}
        </div>
      )}

      {/* Results: Cloud DNA Radar + Cloud Match Cards + Architecture Builder */}
      {result && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-5">
            {/* Winner Summary */}
            <div className="lg:col-span-3 gradient-border-card">
              <div className="gradient-border-inner p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-500 mb-3">
                    <Award className="h-3.5 w-3.5" /> Recommended Match: {result.recommended_model}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {result.project_name}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {result.summary}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {result.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14]/60 p-3 text-[11px] text-slate-500 dark:text-slate-400">
                  {result.alternatives_note}
                </div>
              </div>
            </div>

            {/* Cloud DNA Radar Chart */}
            <div className="lg:col-span-2 glass-panel p-5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1">
                Cloud DNA Profile
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                Normalized 0–100 profile computed from your inputs
              </p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={result.dna_profile}>
                    <PolarGrid stroke="rgba(148,163,184,0.22)" />
                    <PolarAngleAxis dataKey="axis" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      dataKey="score"
                      stroke="#00D9FF"
                      fill="#00D9FF"
                      fillOpacity={0.28}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* All 3 Cloud Match Cards */}
          <div className="grid gap-5 lg:grid-cols-3">
            {result.models.map((m, idx) => {
              const accent = MODEL_ACCENT[m.model] || '#00D9FF';
              const isWinner = idx === 0;
              const isExpanded = expandedModel === m.model;
              return (
                <div
                  key={m.model}
                  className={`glass-panel p-5 flex flex-col ${isWinner ? 'ring-2 ring-[#00D9FF]/60 shadow-glow' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          {m.model}
                        </h3>
                        {isWinner && (
                          <span className="rounded-full bg-[#00D9FF]/20 px-2 py-0.5 text-[10px] font-bold text-cyan-600 dark:text-[#00D9FF]">
                            Top Match
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-emerald-500">
                        ~{formatCurrency(m.estimated_monthly_cost, 0)}/mo sample
                      </p>
                    </div>
                    <ScoreRing percentage={m.match_percentage} color={accent} size={78} label="match" />
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                    {m.suitability}
                  </p>

                  <div className="space-y-1.5 mb-3">
                    {m.pros.slice(0, 2).map((p, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </div>
                    ))}
                    {m.cons.slice(0, 2).map((c, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedModel(isExpanded ? null : m.model)}
                    className="mt-auto inline-flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-cyan-500/40"
                  >
                    <span>Rule Score Breakdown ({m.raw_score} pts)</span>
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5 max-h-48 overflow-y-auto rounded-lg bg-slate-50 dark:bg-[#070B14] p-2.5 space-y-1.5 text-[11px]">
                      {m.score_breakdown.map((b) => (
                        <div key={b.factor} className="flex justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/70 pb-1 last:border-0">
                          <span className="text-slate-600 dark:text-slate-300">{b.factor}</span>
                          <span className="font-bold text-cyan-600 dark:text-[#00D9FF]">+{b.points}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{result.pricing_notice}</span>
          </div>

          {/* Interactive Cloud Architecture Builder (Lazy Loaded) */}
          <Suspense
            fallback={
              <div className="glass-panel flex h-72 items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#00D9FF]" /> Loading interactive architecture canvas…
              </div>
            }
          >
            <ArchitectureCanvas model={result.recommended_model} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
