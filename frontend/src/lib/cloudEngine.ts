import type { CostBreakdownItem, CostRequest, CostResponse, GrowthPoint, ProviderEstimate } from '../types';

/**
 * Mirrors backend/app/engine/cost_calculator.py EXACTLY so the real-time
 * What-If Simulator updates instantaneously at 60fps while dragging sliders.
 * Saving or finalizing snapshots always calls the FastAPI backend.
 */
export const SAMPLE_RATES = {
  vcpu_monthly: 21.5,
  ram_gb_monthly: 3.2,
  storage_gb_monthly: 0.08,
  db_storage_gb_monthly: 0.14,
  bandwidth_gb_monthly: 0.09,
  free_egress_gb: 10,
  traffic_per_1k_users: 1.15,
};

const DB_BASE: Record<string, number> = {
  none: 0,
  shared: 12,
  standard: 35,
  ha: 95,
};

const MODEL_MULT: Record<string, number> = {
  IaaS: 1.0,
  PaaS: 1.18,
  SaaS: 0.65,
};

export const PRICING_NOTICE =
  'Illustrative sample pricing only (USD/month, single region). These estimates are NOT live quotes from AWS, Microsoft Azure, or Google Cloud.';

export const ASSUMPTIONS_SOURCE =
  'Formula baseline: $21.50/vCPU-mo, $3.20/GB RAM-mo, $0.08/GB storage-mo, $0.14/GB DB storage-mo, $0.09/GB egress (first 10 GB free), DB tier base ($0/$12/$35/$95), and $1.15 per 1k MAU for traffic/observability overhead.';

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateCostLocal(input: CostRequest): CostResponse {
  const rawCompute =
    input.vcpu_cores * SAMPLE_RATES.vcpu_monthly + input.ram_gb * SAMPLE_RATES.ram_gb_monthly;

  let computeCost: number;
  let computeNote: string;
  if (input.service_model === 'SaaS') {
    const effUsers = Math.min(input.monthly_active_users, 250000);
    const seatFee = Math.pow(effUsers, 0.72) * 1.45;
    computeCost = round2(seatFee + rawCompute * 0.25);
    computeNote = `SaaS illustrative licensing curve for ${input.monthly_active_users.toLocaleString()} MAU + lightweight add-on compute ($${round2(rawCompute * 0.25)}).`;
  } else {
    const mult = MODEL_MULT[input.service_model];
    computeCost = round2(rawCompute * mult);
    computeNote = `(${input.vcpu_cores} vCPU × $21.50 + ${input.ram_gb} GB RAM × $3.20) × ${mult.toFixed(2)} (${input.service_model} factor).`;
  }

  const storageCost = round2(input.storage_gb * SAMPLE_RATES.storage_gb_monthly);
  const storageNote = `${input.storage_gb} GB × $0.08/GB-month (sample SSD/object rate).`;

  let dbCost: number;
  let dbNote: string;
  if (input.database_tier === 'none') {
    dbCost = 0;
    dbNote = 'No managed database selected ($0.00).';
  } else if (input.service_model === 'SaaS') {
    dbCost = round2(input.database_gb * 0.05);
    dbNote = `Included base DB in SaaS; ${input.database_gb} GB extra archival × $0.05/GB.`;
  } else {
    const base = DB_BASE[input.database_tier] ?? 0;
    dbCost = round2(base + input.database_gb * SAMPLE_RATES.db_storage_gb_monthly);
    dbNote = `Tier '${input.database_tier}' base ($${base}) + ${input.database_gb} GB × $0.14/GB-month.`;
  }

  const billableEgress = Math.max(0, input.bandwidth_gb - SAMPLE_RATES.free_egress_gb);
  const bandwidthCost = round2(billableEgress * SAMPLE_RATES.bandwidth_gb_monthly);
  const bandwidthNote = `max(0, ${input.bandwidth_gb} - 10 free GB) × $0.09/GB egress.`;

  let trafficCost = round2((input.monthly_active_users / 1000) * SAMPLE_RATES.traffic_per_1k_users);
  let trafficNote: string;
  if (input.service_model === 'SaaS') {
    trafficCost = round2(trafficCost * 0.25);
    trafficNote = `Reduced SaaS monitoring/API overhead for ${input.monthly_active_users.toLocaleString()} MAU.`;
  } else {
    trafficNote = `(${input.monthly_active_users.toLocaleString()} / 1,000) × $1.15 LB & observability estimate.`;
  }

  const monthlyTotal = round2(computeCost + storageCost + dbCost + bandwidthCost + trafficCost);
  const annualTotal = round2(monthlyTotal * 12);
  const denom = monthlyTotal > 0 ? monthlyTotal : 1;

  const breakdown: CostBreakdownItem[] = [
    {
      category: input.service_model === 'SaaS' ? 'Platform & Licensing' : 'Compute',
      amount: computeCost,
      share_pct: Math.round((computeCost / denom) * 1000) / 10,
      formula_note: computeNote,
    },
    {
      category: 'Storage',
      amount: storageCost,
      share_pct: Math.round((storageCost / denom) * 1000) / 10,
      formula_note: storageNote,
    },
    {
      category: 'Database',
      amount: dbCost,
      share_pct: Math.round((dbCost / denom) * 1000) / 10,
      formula_note: dbNote,
    },
    {
      category: 'Bandwidth (Egress)',
      amount: bandwidthCost,
      share_pct: Math.round((bandwidthCost / denom) * 1000) / 10,
      formula_note: bandwidthNote,
    },
    {
      category: 'Traffic & Monitoring',
      amount: trafficCost,
      share_pct: Math.round((trafficCost / denom) * 1000) / 10,
      formula_note: trafficNote,
    },
  ];

  let util = 0;
  let status: CostResponse['budget_status'] = 'no_budget';
  if (input.monthly_budget > 0) {
    util = Math.round((monthlyTotal / input.monthly_budget) * 1000) / 10;
    status = util > 100 ? 'over_budget' : util >= 85 ? 'near_limit' : 'under_budget';
  }

  const providerComparison: ProviderEstimate[] = [
    {
      provider: 'AWS',
      sample_services: 'EC2 / App Runner / RDS / S3',
      monthly_total: round2(monthlyTotal * 1.0),
      annual_total: round2(monthlyTotal * 12),
      multiplier: 1.0,
      notes: 'Baseline illustrative index (1.00×). Broadest free-tier & reserved discount options.',
    },
    {
      provider: 'Microsoft Azure',
      sample_services: 'Azure VMs / App Service / Azure SQL / Blob',
      monthly_total: round2(monthlyTotal * 1.04),
      annual_total: round2(monthlyTotal * 1.04 * 12),
      multiplier: 1.04,
      notes: 'Illustrative index (1.04×). Strong hybrid licensing discounts if using Microsoft tools.',
    },
    {
      provider: 'Google Cloud',
      sample_services: 'Compute Engine / Cloud Run / Cloud SQL / GCS',
      monthly_total: round2(monthlyTotal * 0.96),
      annual_total: round2(monthlyTotal * 0.96 * 12),
      multiplier: 0.96,
      notes: 'Illustrative index (0.96×). Automatic sustained-use discounts on select workloads.',
    },
  ];

  const r = input.monthly_growth_pct / 100;
  const growthProjection: GrowthPoint[] = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const users = Math.round(input.monthly_active_users * Math.pow(1 + r, m - 1));
    const estCost = round2(monthlyTotal * Math.pow(1 + r, (m - 1) * 0.65));
    return {
      month: m,
      label: `M${m}`,
      users,
      estimated_cost: estCost,
      budget: round2(input.monthly_budget),
      exceeds_budget: input.monthly_budget > 0 && estCost > input.monthly_budget,
    };
  });

  const tips: string[] = [];
  if (status === 'over_budget') {
    tips.push(
      `Estimated spend exceeds your $${input.monthly_budget.toLocaleString()}/mo budget by $${round2(monthlyTotal - input.monthly_budget).toLocaleString()}. Right-size vCPU/RAM or start on free-tier PaaS services.`
    );
  }
  if (input.vcpu_cores >= 4 && input.service_model === 'IaaS') {
    tips.push(
      'Consider 1-year reserved instances or spot nodes for predictable/batch compute (typically 30–60% lower than on-demand).'
    );
  }
  if (input.bandwidth_gb >= 150) {
    tips.push(
      'Place a CDN/caching layer (e.g., Cloudflare Free Tier) in front of static assets to reduce outbound egress charges.'
    );
  }
  if (input.storage_gb >= 200) {
    tips.push('Use object storage lifecycle policies to move infrequently read files to cold/archive tiers.');
  }
  if (input.database_tier === 'ha' && input.monthly_active_users < 10000) {
    tips.push('High-Availability DB may be premature under 10k MAU; Standard tier + daily backups saves ~$60/mo in sample rates.');
  }
  if (input.service_model === 'PaaS' && monthlyTotal > 450) {
    tips.push('Above ~$450/mo sustained spend, benchmark migrating steady workers to reserved IaaS or containers.');
  }
  if (input.service_model === 'SaaS' && input.monthly_active_users > 25000) {
    tips.push('Per-user SaaS pricing can rise quickly above 25k MAU; compare custom PaaS ownership.');
  }
  if (!tips.length) {
    tips.push('Balanced estimate! Configure billing alerts at 75% and 90% and review idle volumes monthly.');
  }

  return {
    saved: false,
    scenario_name: input.scenario_name,
    service_model: input.service_model,
    monthly_total: monthlyTotal,
    annual_total: annualTotal,
    monthly_budget: round2(input.monthly_budget),
    budget_utilization_pct: util,
    budget_status: status,
    breakdown,
    provider_comparison: providerComparison,
    growth_projection: growthProjection,
    optimization_suggestions: tips,
    suggested_model_hint:
      input.vcpu_cores >= 8 || monthlyTotal >= 600
        ? 'IaaS'
        : input.monthly_active_users <= 2500 && input.monthly_budget <= 100 && input.service_model !== 'SaaS'
          ? 'PaaS'
          : input.service_model,
    pricing_notice: PRICING_NOTICE,
    assumptions_source: ASSUMPTIONS_SOURCE,
    created_at: new Date().toISOString(),
  };
}
