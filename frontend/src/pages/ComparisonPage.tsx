import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Loader2, Shield, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { ServiceModelsResponse } from '../types';

const MODEL_COLORS = {
  IaaS: '#8B5CF6',
  PaaS: '#00D9FF',
  SaaS: '#10B981',
};

export function ComparisonPage() {
  const [data, setData] = useState<ServiceModelsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetricView, setSelectedMetricView] = useState<'radar' | 'bar'>('radar');

  useEffect(() => {
    api
      .serviceModels()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-slate-400 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-[#00D9FF]" /> Loading service model comparison…
      </div>
    );
  }

  const metricKeys: { key: keyof (typeof data.models)[0]['metrics']; label: string }[] = [
    { key: 'cost_efficiency', label: 'Cost' },
    { key: 'scalability', label: 'Scale' },
    { key: 'infrastructure_control', label: 'Control' },
    { key: 'maintenance_simplicity', label: 'Simplicity' },
    { key: 'ease_of_deployment', label: 'Deploy' },
    { key: 'security_control', label: 'Security' },
  ];

  const chartData = metricKeys.map((mk) => ({
    metric: mk.label,
    IaaS: data.models.find((m) => m.id === 'IaaS')?.metrics[mk.key] ?? 0,
    PaaS: data.models.find((m) => m.id === 'PaaS')?.metrics[mk.key] ?? 0,
    SaaS: data.models.find((m) => m.id === 'SaaS')?.metrics[mk.key] ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
            Interactive Service Matrix
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            IaaS vs PaaS vs SaaS Comparison
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Compare control, cost efficiency, scalability, deployment velocity, and shared security responsibilities.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101827] p-1">
          <button
            type="button"
            onClick={() => setSelectedMetricView('radar')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedMetricView === 'radar'
                ? 'bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Radar View
          </button>
          <button
            type="button"
            onClick={() => setSelectedMetricView('bar')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedMetricView === 'bar'
                ? 'bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Bar Chart
          </button>
        </div>
      </div>

      {/* Interactive Chart */}
      <div className="glass-panel p-5">
        <div className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            {selectedMetricView === 'radar' ? (
              <RadarChart data={chartData} outerRadius="68%">
                <PolarGrid stroke="rgba(148,163,184,0.22)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Radar name="IaaS" dataKey="IaaS" stroke={MODEL_COLORS.IaaS} fill={MODEL_COLORS.IaaS} fillOpacity={0.18} />
                <Radar name="PaaS" dataKey="PaaS" stroke={MODEL_COLORS.PaaS} fill={MODEL_COLORS.PaaS} fillOpacity={0.22} />
                <Radar name="SaaS" dataKey="SaaS" stroke={MODEL_COLORS.SaaS} fill={MODEL_COLORS.SaaS} fillOpacity={0.16} />
                <Legend />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Legend />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="IaaS" fill={MODEL_COLORS.IaaS} radius={[4, 4, 0, 0]} />
                <Bar dataKey="PaaS" fill={MODEL_COLORS.PaaS} radius={[4, 4, 0, 0]} />
                <Bar dataKey="SaaS" fill={MODEL_COLORS.SaaS} radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Relative qualitative capability indices (0–100) for educational comparison across IaaS, PaaS, and SaaS.
        </p>
      </div>

      {/* Shared Responsibility Cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        {data.models.map((m) => (
          <div key={m.id} className="glass-panel p-5 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {m.id}
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#070B14]"
                style={{ backgroundColor: MODEL_COLORS[m.id] }}
              >
                {m.name}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">{m.tagline}</p>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14]/70 p-3 mb-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Shield className="h-3.5 w-3.5 text-[#00D9FF]" /> Shared Responsibility Model
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div>
                  <span className="font-semibold text-emerald-500">Provider manages: </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {m.shared_responsibility.provider.join(', ')}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-amber-500">Customer manages: </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {m.shared_responsibility.customer.join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 mb-3">
              {m.pros.slice(0, 3).map((p, i) => (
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

            <div className="mt-auto pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">Examples:</strong> {m.examples.join(', ')}
            </div>
          </div>
        ))}
      </div>

      {/* Responsive Comparison Table */}
      <div className="glass-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Detailed Comparison Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#070B14]/70 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3">Criterion</th>
                <th className="px-5 py-3 text-violet-500">IaaS</th>
                <th className="px-5 py-3 text-cyan-600 dark:text-[#00D9FF]">PaaS</th>
                <th className="px-5 py-3 text-emerald-500">SaaS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {data.comparison_matrix.map((row) => (
                <tr key={row.criterion} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/25">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {row.criterion}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.IaaS}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.PaaS}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.SaaS}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
