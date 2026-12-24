"""Pydantic v2 request and response schemas for CloudWise API."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

ApplicationType = Literal[
    "web_app",
    "saas_business",
    "mobile_backend",
    "ecommerce",
    "data_analytics",
    "ai_ml",
    "microservices",
    "internal_tool",
]

ExpertiseLevel = Literal["beginner", "intermediate", "advanced"]
Level3 = Literal["low", "medium", "high"]
TrafficPattern = Literal["steady", "bursty", "unpredictable", "global_high"]
ServiceModelName = Literal["IaaS", "PaaS", "SaaS"]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    roll_no: str
    problem: int
    commit: str


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=100)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1] or " " in v:
            raise ValueError("Please provide a valid email address.")
        return v

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        return v


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str = "user"
    preferred_theme: str = "dark"
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    auth_provider: str
    user: UserOut


class RecommendRequest(BaseModel):
    project_name: str = Field(default="My Cloud Workload", min_length=2, max_length=100)
    application_type: ApplicationType
    expected_users: int = Field(..., ge=1, le=50_000_000)
    monthly_budget: float = Field(..., ge=0, le=1_000_000)
    technical_expertise: ExpertiseLevel
    storage_gb: float = Field(..., ge=1, le=1_000_000)
    expected_traffic: TrafficPattern
    scalability_requirement: Level3
    infrastructure_control: Level3
    security_requirement: Level3
    save_to_history: bool = True

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Project name must contain at least 2 characters.")
        return v


class ModelScoreDetail(BaseModel):
    model: ServiceModelName
    raw_score: float
    match_percentage: float
    suitability: str
    pros: List[str]
    cons: List[str]
    best_for: List[str]
    responsibility_summary: str
    estimated_monthly_cost: float
    score_breakdown: List[Dict[str, Any]]


class DnaDimension(BaseModel):
    axis: str
    score: float
    explanation: str


class RecommendResponse(BaseModel):
    id: Optional[str] = None
    saved: bool = False
    project_name: str
    recommended_model: ServiceModelName
    confidence_score: float
    summary: str
    reasons: List[str]
    alternatives_note: str
    models: List[ModelScoreDetail]
    dna_profile: List[DnaDimension]
    estimated_monthly_cost: float
    pricing_notice: str
    created_at: str


class CostRequest(BaseModel):
    scenario_name: str = Field(default="Baseline Estimate", min_length=2, max_length=100)
    service_model: ServiceModelName = "PaaS"
    monthly_active_users: int = Field(default=5000, ge=1, le=50_000_000)
    vcpu_cores: float = Field(default=2, ge=0.25, le=256)
    ram_gb: float = Field(default=4, ge=0.5, le=1024)
    storage_gb: float = Field(default=100, ge=1, le=500_000)
    database_gb: float = Field(default=20, ge=0, le=100_000)
    database_tier: Literal["none", "shared", "standard", "ha"] = "standard"
    bandwidth_gb: float = Field(default=200, ge=0, le=500_000)
    monthly_budget: float = Field(default=250, ge=0, le=1_000_000)
    monthly_growth_pct: float = Field(default=12, ge=0, le=100)
    save_to_history: bool = False
    recommendation_id: Optional[str] = None

    @field_validator("scenario_name")
    @classmethod
    def validate_scenario_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Scenario name must contain at least 2 characters.")
        return v


class CostBreakdownItem(BaseModel):
    category: str
    amount: float
    share_pct: float
    formula_note: str


class ProviderEstimate(BaseModel):
    provider: Literal["AWS", "Microsoft Azure", "Google Cloud"]
    sample_services: str
    monthly_total: float
    annual_total: float
    multiplier: float
    notes: str


class GrowthPoint(BaseModel):
    month: int
    label: str
    users: int
    estimated_cost: float
    budget: float
    exceeds_budget: bool


class CostResponse(BaseModel):
    id: Optional[str] = None
    saved: bool = False
    scenario_name: str
    service_model: ServiceModelName
    monthly_total: float
    annual_total: float
    monthly_budget: float
    budget_utilization_pct: float
    budget_status: Literal["under_budget", "near_limit", "over_budget", "no_budget"]
    breakdown: List[CostBreakdownItem]
    provider_comparison: List[ProviderEstimate]
    growth_projection: List[GrowthPoint]
    optimization_suggestions: List[str]
    suggested_model_hint: ServiceModelName
    pricing_notice: str
    assumptions_source: str
    created_at: str


class ReportCreateRequest(BaseModel):
    title: str = Field(default="CloudWise Advisory Report", min_length=3, max_length=120)
    format: Literal["json", "markdown", "html"] = "html"
    recommendation_id: Optional[str] = None
    cost_estimate_id: Optional[str] = None
    recommendation_snapshot: Optional[Dict[str, Any]] = None
    cost_snapshot: Optional[Dict[str, Any]] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Report title must contain at least 3 characters.")
        return v
