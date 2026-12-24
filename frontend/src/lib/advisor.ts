import type { CostResponse, RecommendResponse } from '../types';

export interface AdvisorFaq {
  id: string;
  question: string;
  answer: string;
}

export const ADVISOR_FAQS: AdvisorFaq[] = [
  {
    id: 'models',
    question: 'What is the difference between IaaS, PaaS, and SaaS?',
    answer:
      'IaaS gives you virtual servers, storage, and networking (you manage the OS and code). PaaS manages servers and OS patching so you focus on deploying code (like Render, Vercel, or Cloud Run). SaaS delivers finished software over the browser (like Google Workspace or Salesforce).',
  },
  {
    id: 'free-stack',
    question: 'Why does CloudWise use Vercel, Render, and Supabase?',
    answer:
      'All three provide verified free plans that do not require a credit card, making them ideal for hackathons and student projects. Note: Render free web services sleep after 15 minutes of inactivity, and Supabase pauses free projects after 7 days of complete inactivity.',
  },
  {
    id: 'scoring',
    question: 'How does the Cloud Match scoring work?',
    answer:
      'CloudWise uses a deterministic, transparent weighted rule engine across 9 inputs (application type, expertise, control, scalability, traffic, security, users, budget, and storage). No paid AI API or random numbers are used — every point is shown in the breakdown.',
  },
  {
    id: 'pricing',
    question: 'Are the AWS, Azure, and GCP costs live quotes?',
    answer:
      'No. All prices are clearly labeled illustrative sample estimates derived from public on-demand unit rates (USD, single standard region). Always verify production quotes in each provider’s official pricing calculator.',
  },
  {
    id: 'save-cost',
    question: 'What are the fastest ways to lower cloud spend?',
    answer:
      '1) Right-size idle vCPU/RAM. 2) Put a free CDN in front of static assets to reduce egress fees. 3) Use storage lifecycle archiving. 4) Avoid High-Availability DB tiers until traffic justifies failover cost. 5) Start on PaaS free tiers for MVPs.',
  },
  {
    id: 'rls',
    question: 'How does CloudWise keep each user’s data isolated?',
    answer:
      'Every table in Supabase PostgreSQL enables Row Level Security (RLS) with policies checking auth.uid() = user_id. In local SQLite mode, every FastAPI query explicitly filters by the authenticated JWT’s user_id.',
  },
];

export function generateContextualInsight(
  latestRec: RecommendResponse | null,
  latestCost: CostResponse | null
): string[] {
  const notes: string[] = [];

  if (latestRec) {
    notes.push(
      `Latest Cloud DNA match: ${latestRec.recommended_model} (${latestRec.confidence_score}% match) for "${latestRec.project_name}".`
    );
  }
  if (latestCost) {
    if (latestCost.budget_status === 'over_budget') {
      notes.push(
        `Budget Alert: "${latestCost.scenario_name}" is at ${latestCost.budget_utilization_pct}% of your $${latestCost.monthly_budget}/mo budget. Consider lowering vCPU, switching DB tier, or starting on a PaaS free tier.`
      );
    } else if (latestCost.budget_status === 'near_limit') {
      notes.push(
        `Heads up: "${latestCost.scenario_name}" uses ${latestCost.budget_utilization_pct}% of budget. Watch growth thresholds in the Scale Predictor.`
      );
    } else if (latestCost.budget_status === 'under_budget') {
      notes.push(
        `Healthy headroom: "${latestCost.scenario_name}" uses ${latestCost.budget_utilization_pct}% of your $${latestCost.monthly_budget}/mo budget.`
      );
    }
    const crossing = latestCost.growth_projection.find((p) => p.exceeds_budget);
    if (crossing) {
      notes.push(
        `Scale Predictor estimate: At the current growth rate, spend crosses your budget around Month ${crossing.month} (~${crossing.users.toLocaleString()} users).`
      );
    }
  }
  if (notes.length === 0) {
    notes.push(
      'Run the Cloud DNA Profiler or adjust sliders in the What-If Simulator to receive live rule-based architecture and budget advice.'
    );
  }
  return notes;
}

export function answerAdvisorQuery(
  query: string,
  latestRec: RecommendResponse | null,
  latestCost: CostResponse | null
): string {
  const q = query.toLowerCase();
  if (q.includes('iaas') || q.includes('paas') || q.includes('saas') || q.includes('difference')) {
    return ADVISOR_FAQS[0].answer;
  }
  if (q.includes('free') || q.includes('vercel') || q.includes('render') || q.includes('supabase') || q.includes('card')) {
    return ADVISOR_FAQS[1].answer;
  }
  if (q.includes('score') || q.includes('algorithm') || q.includes('match') || q.includes('ai')) {
    return ADVISOR_FAQS[2].answer;
  }
  if (q.includes('price') || q.includes('aws') || q.includes('azure') || q.includes('gcp') || q.includes('live')) {
    return ADVISOR_FAQS[3].answer;
  }
  if (q.includes('save') || q.includes('cheap') || q.includes('reduce') || q.includes('optimi')) {
    if (latestCost && latestCost.optimization_suggestions.length > 0) {
      return `For your active scenario "${latestCost.scenario_name}": ${latestCost.optimization_suggestions.join(' ')}`;
    }
    return ADVISOR_FAQS[4].answer;
  }
  if (q.includes('security') || q.includes('rls') || q.includes('auth') || q.includes('data')) {
    return ADVISOR_FAQS[5].answer;
  }
  if (q.includes('budget') || q.includes('cost') || q.includes('spend')) {
    if (latestCost) {
      return `Active estimate "${latestCost.scenario_name}" is $${latestCost.monthly_total.toLocaleString()}/mo ($${latestCost.annual_total.toLocaleString()}/yr, illustrative). Status: ${latestCost.budget_status.replace('_', ' ')}.`;
    }
    return 'Open the Cost Calculator & What-If Simulator to estimate monthly and annual expenditure across AWS, Azure, and Google Cloud.';
  }
  if (q.includes('recommend') || q.includes('why')) {
    if (latestRec) {
      return `${latestRec.summary} Top reasons: ${latestRec.reasons.slice(0, 2).join(' | ')}`;
    }
    return 'Complete the Cloud DNA Profiler to get a deterministic IaaS, PaaS, or SaaS recommendation with full reasoning.';
  }
  return 'I am CloudWise Smart Advisor (rule-based, zero paid AI APIs). Ask me about IaaS vs PaaS vs SaaS, your budget, how scoring works, cost optimization, security/RLS, or the free-tier stack!';
}
