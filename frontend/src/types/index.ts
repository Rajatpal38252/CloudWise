export type ServiceModelName = 'IaaS' | 'PaaS' | 'SaaS';

export type ApplicationType =
  | 'web_app'
  | 'saas_business'
  | 'mobile_backend'
  | 'ecommerce'
  | 'data_analytics'
  | 'ai_ml'
  | 'microservices'
  | 'internal_tool';

export type ExpertiseLevel = 'beginner' | 'intermediate' | 'advanced';
export type Level3 = 'low' | 'medium' | 'high';
export type TrafficPattern = 'steady' | 'bursty' | 'unpredictable' | 'global_high';
export type DatabaseTier = 'none' | 'shared' | 'standard' | 'ha';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  preferred_theme: 'dark' | 'light';
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  auth_provider: string;
  user: User;
}

export interface HealthResponse {
  status: 'ok';
  roll_no: string;
  problem: number;
  commit: string;
}

export interface ScoreBreakdownItem {
  factor: string;
  points: number;
  reason: string;
}

export interface ModelScoreDetail {
  model: ServiceModelName;
  raw_score: number;
  match_percentage: number;
  suitability: string;
  pros: string[];
  cons: string[];
  best_for: string[];
  responsibility_summary: string;
  estimated_monthly_cost: number;
  score_breakdown: ScoreBreakdownItem[];
}

export interface DnaDimension {
  axis: string;
  score: number;
  explanation: string;
}

export interface RecommendRequest {
  project_name: string;
  application_type: ApplicationType;
  expected_users: number;
  monthly_budget: number;
  technical_expertise: ExpertiseLevel;
  storage_gb: number;
  expected_traffic: TrafficPattern;
  scalability_requirement: Level3;
  infrastructure_control: Level3;
  security_requirement: Level3;
  save_to_history?: boolean;
}

export interface RecommendResponse {
  id?: string | null;
  saved: boolean;
  project_name: string;
  recommended_model: ServiceModelName;
  confidence_score: number;
  summary: string;
  reasons: string[];
  alternatives_note: string;
  models: ModelScoreDetail[];
  dna_profile: DnaDimension[];
  estimated_monthly_cost: number;
  pricing_notice: string;
  created_at: string;
}

export interface CostRequest {
  scenario_name: string;
  service_model: ServiceModelName;
  monthly_active_users: number;
  vcpu_cores: number;
  ram_gb: number;
  storage_gb: number;
  database_gb: number;
  database_tier: DatabaseTier;
  bandwidth_gb: number;
  monthly_budget: number;
  monthly_growth_pct: number;
  save_to_history?: boolean;
  recommendation_id?: string | null;
}

export interface CostBreakdownItem {
  category: string;
  amount: number;
  share_pct: number;
  formula_note: string;
}

export interface ProviderEstimate {
  provider: 'AWS' | 'Microsoft Azure' | 'Google Cloud';
  sample_services: string;
  monthly_total: number;
  annual_total: number;
  multiplier: number;
  notes: string;
}

export interface GrowthPoint {
  month: number;
  label: string;
  users: number;
  estimated_cost: number;
  budget: number;
  exceeds_budget: boolean;
}

export interface CostResponse {
  id?: string | null;
  saved: boolean;
  scenario_name: string;
  service_model: ServiceModelName;
  monthly_total: number;
  annual_total: number;
  monthly_budget: number;
  budget_utilization_pct: number;
  budget_status: 'under_budget' | 'near_limit' | 'over_budget' | 'no_budget';
  breakdown: CostBreakdownItem[];
  provider_comparison: ProviderEstimate[];
  growth_projection: GrowthPoint[];
  optimization_suggestions: string[];
  suggested_model_hint: ServiceModelName;
  pricing_notice: string;
  assumptions_source: string;
  created_at: string;
}

export interface ServiceModelMetadata {
  id: ServiceModelName;
  name: string;
  tagline: string;
  examples: string[];
  metrics: {
    cost_efficiency: number;
    scalability: number;
    infrastructure_control: number;
    maintenance_simplicity: number;
    ease_of_deployment: number;
    security_control: number;
  };
  cost_profile: string;
  scalability_profile: string;
  maintenance_responsibility: string;
  security_responsibility: string;
  pros: string[];
  cons: string[];
  use_cases: string[];
  shared_responsibility: {
    provider: string[];
    customer: string[];
  };
}

export interface ComparisonMatrixRow {
  criterion: string;
  IaaS: string;
  PaaS: string;
  SaaS: string;
}

export interface ServiceModelsResponse {
  models: ServiceModelMetadata[];
  comparison_matrix: ComparisonMatrixRow[];
  pricing_notice: string;
  assumptions_source: string;
  sample_rates: Record<string, number>;
}

export interface SavedRecommendation {
  id: string;
  user_id: string;
  project_name: string;
  recommended_model: ServiceModelName;
  confidence_score: number;
  requirements: RecommendRequest;
  scores: ModelScoreDetail[];
  dna_profile: DnaDimension[];
  explanation: {
    summary: string;
    reasons: string[];
    alternatives_note: string;
    pricing_notice: string;
  };
  estimated_monthly_cost: number;
  created_at: string;
}

export interface SavedCostEstimate {
  id: string;
  user_id: string;
  recommendation_id?: string | null;
  scenario_name: string;
  inputs: CostRequest;
  monthly_total: number;
  annual_total: number;
  breakdown: CostBreakdownItem[];
  provider_comparison: ProviderEstimate[];
  optimization_tips: string[];
  created_at: string;
}

export interface SavedReport {
  id: string;
  user_id: string;
  recommendation_id?: string | null;
  cost_estimate_id?: string | null;
  title: string;
  format: 'json' | 'markdown' | 'html';
  storage_path?: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface DashboardSummary {
  total_recommendations: number;
  total_cost_estimates: number;
  total_reports: number;
  average_monthly_cost: number;
  latest_recommended_model: ServiceModelName | null;
  model_distribution: { model: ServiceModelName; count: number }[];
  cost_trend: { label: string; monthly_total: number; annual_total: number; created_at: string }[];
  recent_recommendations: SavedRecommendation[];
  recent_cost_estimates: SavedCostEstimate[];
}
