import type {
  AuthResponse,
  CostRequest,
  CostResponse,
  DashboardSummary,
  HealthResponse,
  RecommendRequest,
  RecommendResponse,
  SavedCostEstimate,
  SavedRecommendation,
  SavedReport,
  ServiceModelsResponse,
  User,
} from '../types';

const TOKEN_KEY = 'cloudwise_auth_token';

// Empty string in local dev uses Vite proxy (/api -> http://127.0.0.1:8000).
// Set VITE_API_BASE_URL on Vercel to your Render backend URL.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the CloudWise API server. If deployed on a free tier, it may be waking up (~50s).',
      0
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody.detail === 'string') detail = errBody.detail;
      else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        detail = errBody.detail[0].msg;
      }
    } catch {
      // keep fallback message
    }
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => request<HealthResponse>('/health'),

  register: (email: string, password: string, full_name: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ status: string }>('/api/auth/logout', { method: 'POST' }),

  me: () => request<User>('/api/auth/me'),

  recommend: (payload: RecommendRequest) =>
    request<RecommendResponse>('/api/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  calculateCost: (payload: CostRequest) =>
    request<CostResponse>('/api/calculate-cost', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  serviceModels: () => request<ServiceModelsResponse>('/api/service-models'),

  dashboardSummary: () => request<DashboardSummary>('/api/dashboard-summary'),

  history: () =>
    request<{
      recommendations: SavedRecommendation[];
      cost_estimates: SavedCostEstimate[];
      reports: SavedReport[];
    }>('/api/history'),

  deleteRecommendation: (id: string) =>
    request<{ status: string }>(`/api/history/recommendations/${id}`, { method: 'DELETE' }),

  deleteCostEstimate: (id: string) =>
    request<{ status: string }>(`/api/history/cost-estimates/${id}`, { method: 'DELETE' }),

  createReport: (payload: {
    title: string;
    format: 'json' | 'markdown' | 'html';
    recommendation_id?: string | null;
    cost_estimate_id?: string | null;
    recommendation_snapshot?: Record<string, unknown> | null;
    cost_snapshot?: Record<string, unknown> | null;
  }) =>
    request<SavedReport>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  downloadReport: async (id: string, fallbackName: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/api/reports/${id}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new ApiError('Failed to download report.', res.status);
    const blob = await res.blob();
    const disp = res.headers.get('content-disposition') || '';
    const match = disp.match(/filename="?([^"]+)"?/i);
    const filename = match ? match[1] : fallbackName;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
