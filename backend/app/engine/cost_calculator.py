"""Transparent, illustrative cloud cost calculator for AWS, Azure, and GCP.

IMPORTANT:
All unit rates below are ILLUSTRATIVE SAMPLE ESTIMATES based on typical
on-demand public cloud pricing tiers as of 2025/2026 (USD, single standard
region). They are NOT live API quotes from AWS, Microsoft Azure, or Google Cloud.
Always verify current quotes using official provider pricing calculators.
"""
from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Dict, List, Literal, Tuple

# Documented illustrative baseline monthly rates (USD)
SAMPLE_RATES = {
    "vcpu_monthly": 21.50,        # ~$0.0295/vCPU-hr x 730 hrs
    "ram_gb_monthly": 3.20,       # ~$0.0044/GB-hr x 730 hrs
    "storage_gb_monthly": 0.08,   # SSD block/object blended estimate per GB-mo
    "db_storage_gb_monthly": 0.14,# Managed relational storage per GB-mo
    "bandwidth_gb_monthly": 0.09, # Outbound egress per GB (after tiny free allowance)
    "free_egress_gb": 10.0,       # Illustrative modest free egress deduction
    "traffic_per_1k_users": 1.15, # Load balancing / requests / monitoring overhead
}

DB_TIER_BASE_MONTHLY = {
    "none": 0.0,
    "shared": 12.0,
    "standard": 35.0,
    "ha": 95.0,
}

# Service-model platform adjustments (transparent multipliers)
MODEL_COMPUTE_MULTIPLIER = {
    "IaaS": 1.00,  # Direct VM allocation baseline
    "PaaS": 1.18,  # Small managed runtime convenience premium (saves DevOps hours)
    "SaaS": 0.65,  # Base infra replaced by vendor; seat license added separately
}

SAAS_SEAT_COST_ESTIMATE = 0.06  # Blended illustrative rate per active user (capped model)

# Illustrative relative multipliers comparing sample on-demand pricing shapes
PROVIDER_PROFILES = [
    {
        "provider": "AWS",
        "multiplier": 1.00,
        "sample_services": "EC2 / App Runner / RDS / S3",
        "notes": "Baseline illustrative index (1.00x). Broadest free-tier & reserved discount options.",
    },
    {
        "provider": "Microsoft Azure",
        "multiplier": 1.04,
        "sample_services": "Azure VMs / App Service / Azure SQL / Blob",
        "notes": "Illustrative index (1.04x). Strong hybrid licensing discounts if using Microsoft tools.",
    },
    {
        "provider": "Google Cloud",
        "multiplier": 0.96,
        "sample_services": "Compute Engine / Cloud Run / Cloud SQL / GCS",
        "notes": "Illustrative index (0.96x). Automatic sustained-use discounts on select workloads.",
    },
]

PRICING_NOTICE = (
    "Illustrative sample pricing only (USD/month, single region). "
    "These estimates are NOT live quotes from AWS, Microsoft Azure, or Google Cloud."
)

ASSUMPTIONS_SOURCE = (
    "Formula baseline: $21.50/vCPU-mo, $3.20/GB RAM-mo, $0.08/GB storage-mo, "
    "$0.14/GB DB storage-mo, $0.09/GB egress (first 10 GB free), "
    "DB tier base ($0/$12/$35/$95), and $1.15 per 1k monthly active users for "
    "traffic/observability overhead. Adapted from general public on-demand ranges."
)


def calculate_cost_breakdown(
    *,
    scenario_name: str,
    service_model: Literal["IaaS", "PaaS", "SaaS"],
    monthly_active_users: int,
    vcpu_cores: float,
    ram_gb: float,
    storage_gb: float,
    database_gb: float,
    database_tier: Literal["none", "shared", "standard", "ha"],
    bandwidth_gb: float,
    monthly_budget: float,
    monthly_growth_pct: float,
) -> Dict:
    """Compute monthly/annual cost breakdown, provider comparison, and 12-month forecast."""
    # 1. Compute (or SaaS blended subscription equivalent)
    raw_compute = (
        vcpu_cores * SAMPLE_RATES["vcpu_monthly"]
        + ram_gb * SAMPLE_RATES["ram_gb_monthly"]
    )
    compute_mult = MODEL_COMPUTE_MULTIPLIER[service_model]
    if service_model == "SaaS":
        # Illustrative SaaS model: smaller infra base + tiered seat/MAU licensing
        effective_users = min(monthly_active_users, 250_000)
        seat_fee = math.pow(effective_users, 0.72) * 1.45
        compute_cost = round(seat_fee + raw_compute * 0.25, 2)
        compute_note = (
            f"SaaS illustrative licensing curve for {monthly_active_users:,} MAU "
            f"+ lightweight add-on compute (${round(raw_compute * 0.25, 2)})."
        )
    else:
        compute_cost = round(raw_compute * compute_mult, 2)
        compute_note = (
            f"({vcpu_cores} vCPU x $21.50 + {ram_gb} GB RAM x $3.20) x {compute_mult:.2f} "
            f"({service_model} factor)."
        )

    # 2. Storage
    storage_cost = round(storage_gb * SAMPLE_RATES["storage_gb_monthly"], 2)
    storage_note = f"{storage_gb:g} GB x $0.08/GB-month (sample SSD/object rate)."

    # 3. Managed Database
    if database_tier == "none":
        db_cost = 0.0
        db_note = "No managed database selected ($0.00)."
    elif service_model == "SaaS":
        # SaaS typically bundles basic data storage inside the subscription
        db_cost = round(database_gb * 0.05, 2)
        db_note = f"Included base DB in SaaS; {database_gb:g} GB extra archival x $0.05/GB."
    else:
        db_base = DB_TIER_BASE_MONTHLY[database_tier]
        db_storage = database_gb * SAMPLE_RATES["db_storage_gb_monthly"]
        db_cost = round(db_base + db_storage, 2)
        db_note = (
            f"Tier '{database_tier}' base (${db_base:.0f}) + "
            f"{database_gb:g} GB x $0.14/GB-month."
        )

    # 4. Network Bandwidth (egress after small free allowance)
    billable_egress = max(0.0, bandwidth_gb - SAMPLE_RATES["free_egress_gb"])
    bandwidth_cost = round(billable_egress * SAMPLE_RATES["bandwidth_gb_monthly"], 2)
    bandwidth_note = (
        f"max(0, {bandwidth_gb:g} - 10 free GB) x $0.09/GB egress."
    )

    # 5. Traffic, Load Balancing & Monitoring Overhead
    traffic_cost = round((monthly_active_users / 1000.0) * SAMPLE_RATES["traffic_per_1k_users"], 2)
    if service_model == "SaaS":
        traffic_cost = round(traffic_cost * 0.25, 2)
        traffic_note = f"Reduced SaaS monitoring/API overhead for {monthly_active_users:,} MAU."
    else:
        traffic_note = f"({monthly_active_users:,} / 1,000) x $1.15 LB & observability estimate."

    monthly_total = round(compute_cost + storage_cost + db_cost + bandwidth_cost + traffic_cost, 2)
    annual_total = round(monthly_total * 12, 2)

    raw_items: List[Tuple[str, float, str]] = [
        ("Compute" if service_model != "SaaS" else "Platform & Licensing", compute_cost, compute_note),
        ("Storage", storage_cost, storage_note),
        ("Database", db_cost, db_note),
        ("Bandwidth (Egress)", bandwidth_cost, bandwidth_note),
        ("Traffic & Monitoring", traffic_cost, traffic_note),
    ]
    denom = monthly_total if monthly_total > 0 else 1.0
    breakdown = [
        {
            "category": name,
            "amount": amount,
            "share_pct": round((amount / denom) * 100, 1),
            "formula_note": note,
        }
        for name, amount, note in raw_items
    ]

    # Budget utilization
    if monthly_budget <= 0:
        utilization = 0.0
        budget_status = "no_budget"
    else:
        utilization = round((monthly_total / monthly_budget) * 100, 1)
        if utilization > 100:
            budget_status = "over_budget"
        elif utilization >= 85:
            budget_status = "near_limit"
        else:
            budget_status = "under_budget"

    # Illustrative AWS / Azure / Google Cloud comparison
    provider_comparison = [
        {
            "provider": p["provider"],
            "sample_services": p["sample_services"],
            "monthly_total": round(monthly_total * p["multiplier"], 2),
            "annual_total": round(monthly_total * p["multiplier"] * 12, 2),
            "multiplier": p["multiplier"],
            "notes": p["notes"],
        }
        for p in PROVIDER_PROFILES
    ]

    # 12-month Scale Predictor projection (compounding MAU + sub-linear infra scaling)
    growth_rate = monthly_growth_pct / 100.0
    growth_projection = []
    for m in range(1, 13):
        projected_users = int(round(monthly_active_users * math.pow(1 + growth_rate, m - 1)))
        # Infra grows slightly slower than users due to efficiency/bin-packing (elasticity 0.65)
        scale_factor = math.pow(1 + growth_rate, (m - 1) * 0.65)
        projected_cost = round(monthly_total * scale_factor, 2)
        growth_projection.append(
            {
                "month": m,
                "label": f"M{m}",
                "users": projected_users,
                "estimated_cost": projected_cost,
                "budget": round(monthly_budget, 2),
                "exceeds_budget": monthly_budget > 0 and projected_cost > monthly_budget,
            }
        )

    # Contextual cost optimization suggestions
    tips: List[str] = []
    if budget_status == "over_budget":
        gap = round(monthly_total - monthly_budget, 2)
        tips.append(
            f"Estimated spend exceeds your ${monthly_budget:,.2f}/mo budget by ${gap:,.2f}. "
            "Right-size vCPU/RAM or start on free-tier PaaS services before scaling up."
        )
    if vcpu_cores >= 4 and service_model == "IaaS":
        tips.append(
            "Consider 1-year reserved instances or spot/preemptible nodes for predictable or batch compute "
            "(typically 30–60% lower than on-demand rates)."
        )
    if bandwidth_gb >= 150:
        tips.append(
            "Add a CDN/caching layer (e.g., Cloudflare Free Tier) in front of static assets and API responses "
            "to reduce outbound egress fees."
        )
    if storage_gb >= 200:
        tips.append(
            "Enable object storage lifecycle rules to archive infrequently accessed files to cold/infrequent tiers."
        )
    if database_tier == "ha" and monthly_active_users < 10_000:
        tips.append(
            "Your user count may not yet require High-Availability DB clustering; starting on Standard tier "
            "with automated daily backups saves ~$60/mo in sample rates."
        )
    if service_model == "PaaS" and monthly_total > 450:
        tips.append(
            "At higher sustained spend (>$450/mo), evaluate migrating steady background workloads from PaaS "
            "to reserved IaaS or containers to lower unit compute costs."
        )
    if service_model == "SaaS" and monthly_active_users > 25_000:
        tips.append(
            "Per-user SaaS pricing can grow steep above 25k active users; compare building core workflows on PaaS."
        )
    if not tips:
        tips.append(
            "Your estimate looks well-balanced. Enable budget alerts at 75% and 90% utilization, "
            "and monitor unused volumes or idle dev environments monthly."
        )

    # Suggested model hint based purely on scale & budget
    if monthly_active_users <= 2_500 and monthly_budget <= 100 and service_model != "SaaS":
        hint: Literal["IaaS", "PaaS", "SaaS"] = "PaaS"
    elif vcpu_cores >= 8 or monthly_total >= 600:
        hint = "IaaS"
    elif monthly_active_users <= 500 and database_tier in ("none", "shared"):
        hint = service_model
    else:
        hint = service_model

    return {
        "scenario_name": scenario_name,
        "service_model": service_model,
        "monthly_total": monthly_total,
        "annual_total": annual_total,
        "monthly_budget": round(monthly_budget, 2),
        "budget_utilization_pct": utilization,
        "budget_status": budget_status,
        "breakdown": breakdown,
        "provider_comparison": provider_comparison,
        "growth_projection": growth_projection,
        "optimization_suggestions": tips,
        "suggested_model_hint": hint,
        "pricing_notice": PRICING_NOTICE,
        "assumptions_source": ASSUMPTIONS_SOURCE,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


def quick_estimate_for_model(
    service_model: Literal["IaaS", "PaaS", "SaaS"],
    expected_users: int,
    storage_gb: float,
    scalability_requirement: str,
) -> float:
    """Derive a sensible illustrative monthly cost preview for a recommendation card."""
    # Map expected user count to right-sized sample compute specs
    if expected_users <= 500:
        vcpu, ram, db_gb, db_tier, bw = 1.0, 2.0, 5.0, "shared", 25.0
    elif expected_users <= 5_000:
        vcpu, ram, db_gb, db_tier, bw = 2.0, 4.0, 20.0, "standard", 120.0
    elif expected_users <= 50_000:
        vcpu, ram, db_gb, db_tier, bw = 4.0, 16.0, 80.0, "standard", 500.0
    else:
        vcpu, ram, db_gb, db_tier, bw = 8.0, 32.0, 250.0, "ha", 1800.0

    if scalability_requirement == "high" and db_tier == "shared":
        db_tier = "standard"

    result = calculate_cost_breakdown(
        scenario_name=f"{service_model} Quick Estimate",
        service_model=service_model,
        monthly_active_users=expected_users,
        vcpu_cores=vcpu,
        ram_gb=ram,
        storage_gb=storage_gb,
        database_gb=db_gb,
        database_tier=db_tier,  # type: ignore[arg-type]
        bandwidth_gb=bw,
        monthly_budget=0,
        monthly_growth_pct=10,
    )
    return result["monthly_total"]
