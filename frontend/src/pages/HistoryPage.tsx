import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Compass,
  Download,
  FileText,
  Loader2,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ToastProvider';
import { formatCurrency, formatDate } from '../lib/utils';
import type { SavedCostEstimate, SavedRecommendation, SavedReport } from '../types';

export function HistoryPage() {
  const [recommendations, setRecommendations] = useState<SavedRecommendation[]>([]);
  const [costEstimates, setCostEstimates] = useState<SavedCostEstimate[]>([]);
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportFormat, setReportFormat] = useState<'html' | 'markdown' | 'json'>('html');
  const [reportTitle, setReportTitle] = useState('CloudWise Advisory Report');
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.history();
      setRecommendations(data.recommendations);
      setCostEstimates(data.cost_estimates);
      setReports(data.reports);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Could not load history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGenerateReport = async (recId?: string, costId?: string) => {
    setGenerating(true);
    try {
      const created = await api.createReport({
        title: reportTitle.trim() || 'CloudWise Advisory Report',
        format: reportFormat,
        recommendation_id: recId || recommendations[0]?.id || null,
        cost_estimate_id: costId || costEstimates[0]?.id || null,
      });
      toast(`Generated ${reportFormat.toUpperCase()} report!`, 'success');
      setReports((prev) => [created, ...prev]);
      await api.downloadReport(created.id, `${created.title}.${reportFormat === 'markdown' ? 'md' : reportFormat}`);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Report generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteRec = async (id: string) => {
    try {
      await api.deleteRecommendation(id);
      setRecommendations((prev) => prev.filter((r) => r.id !== id));
      toast('Recommendation deleted.', 'info');
    } catch {
      toast('Failed to delete recommendation.', 'error');
    }
  };

  const handleDeleteCost = async (id: string) => {
    try {
      await api.deleteCostEstimate(id);
      setCostEstimates((prev) => prev.filter((c) => c.id !== id));
      toast('Cost estimate deleted.', 'info');
    } catch {
      toast('Failed to delete cost estimate.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin text-[#00D9FF]" /> Loading saved history…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-[#00D9FF]">
          Protected User Records
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
          History & Report Generator
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Only records owned by your authenticated account appear here (enforced via JWT & RLS).
        </p>
      </div>

      {/* Generate Report Panel */}
      <div className="gradient-border-card">
        <div className="gradient-border-inner p-5 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Report Title
            </label>
            <input
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Export Format
            </label>
            <select
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value as 'html' | 'markdown' | 'json')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
            >
              <option value="html">HTML (Print to PDF)</option>
              <option value="markdown">Markdown (.md)</option>
              <option value="json">Structured JSON</option>
            </select>
          </div>
          <button
            type="button"
            disabled={generating || (recommendations.length === 0 && costEstimates.length === 0)}
            onClick={() => handleGenerateReport()}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-5 py-2 text-xs font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlusCircle className="h-3.5 w-3.5" />}
            Generate & Download
          </button>
        </div>
      </div>

      {/* Recommendations Table */}
      <div className="glass-panel p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <Compass className="h-4 w-4 text-[#00D9FF]" /> Saved Recommendations ({recommendations.length})
          </h2>
          <Link to="/recommend" className="text-xs font-semibold text-cyan-600 dark:text-[#00D9FF] hover:underline">
            + New profile
          </Link>
        </div>
        {recommendations.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No saved recommendations yet.</p>
        ) : (
          <div className="space-y-2.5">
            {recommendations.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14]/60 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-[#00D9FF]">
                      {r.recommended_model} · {r.confidence_score}%
                    </span>
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {r.project_name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDate(r.created_at)} · Est. {formatCurrency(r.estimated_monthly_cost, 2)}/mo (sample)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateReport(r.id, undefined)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold hover:border-cyan-500/50"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRec(r.id)}
                    aria-label="Delete recommendation"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cost Estimates */}
      <div className="glass-panel p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <Calculator className="h-4 w-4 text-violet-400" /> Saved Cost Scenarios ({costEstimates.length})
          </h2>
          <Link to="/calculator" className="text-xs font-semibold text-cyan-600 dark:text-[#00D9FF] hover:underline">
            + New scenario
          </Link>
        </div>
        {costEstimates.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No saved cost estimates yet.</p>
        ) : (
          <div className="space-y-2.5">
            {costEstimates.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14]/60 px-4 py-3"
              >
                <div>
                  <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {c.scenario_name}
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDate(c.created_at)} · {formatCurrency(c.monthly_total, 2)}/mo · {formatCurrency(c.annual_total, 2)}/yr (sample)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCost(c.id)}
                  aria-label="Delete estimate"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generated Reports */}
      <div className="glass-panel p-5">
        <h2 className="font-display text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white mb-3">
          <FileText className="h-4 w-4 text-emerald-400" /> Generated Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No reports generated yet. Use the panel above to create one.</p>
        ) : (
          <div className="space-y-2.5">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14]/60 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-500">
                      {rep.format}
                    </span>
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {rep.title}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatDate(rep.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    api
                      .downloadReport(rep.id, `${rep.title}.${rep.format === 'markdown' ? 'md' : rep.format}`)
                      .catch((e) => toast(e.message, 'error'))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#00D9FF] px-3 py-1.5 text-[11px] font-bold text-white dark:text-[#070B14]"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
