"""Transparent rule-based Cloud DNA & Cloud Match recommendation engine.

Zero paid AI APIs are used. Every score contribution is explicit, deterministic,
and returned in `score_breakdown` so students and evaluators can verify and
explain why a specific cloud service model (IaaS, PaaS, or SaaS) won.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Tuple

from app.engine.cost_calculator import PRICING_NOTICE, quick_estimate_for_model
from app.engine.service_models import get_service_model_map

ModelKey = Literal["IaaS", "PaaS", "SaaS"]

# Application type baseline weights (IaaS, PaaS, SaaS)
APP_TYPE_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "web_app": (10, 26, 12, "Full-stack web apps thrive on rapid PaaS deployment."),
    "saas_business": (12, 22, 24, "Standard business software can leverage SaaS or custom PaaS."),
    "mobile_backend": (14, 28, 8, "APIs and mobile backends benefit from managed PaaS scaling."),
    "ecommerce": (14, 22, 20, "E-commerce fits managed SaaS storefronts or customizable PaaS."),
    "data_analytics": (28, 16, 6, "Custom pipelines and heavy compute favor flexible IaaS."),
    "ai_ml": (30, 14, 6, "GPU/custom runtime control strongly favors IaaS infrastructure."),
    "microservices": (28, 18, 2, "Container orchestration and custom networking fit IaaS."),
    "internal_tool": (4, 16, 30, "Internal productivity workflows are fastest to launch with SaaS."),
}

EXPERTISE_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "beginner": (2, 16, 26, "Lower DevOps experience benefits from managed SaaS/PaaS."),
    "intermediate": (12, 22, 14, "Intermediate teams gain peak velocity on PaaS."),
    "advanced": (26, 16, 6, "Experienced engineers can unlock full IaaS control safely."),
}

CONTROL_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "low": (2, 14, 28, "Low infrastructure control need minimizes ops via SaaS."),
    "medium": (14, 24, 10, "Moderate control fits PaaS configuration without OS chores."),
    "high": (30, 10, 2, "High OS/network control requirement strongly points to IaaS."),
}

SCALABILITY_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "low": (8, 12, 16, "Modest scaling needs are easy to satisfy on SaaS or small PaaS."),
    "medium": (12, 18, 12, "Moderate growth is well served by auto-scaling PaaS."),
    "high": (20, 20, 10, "High scalability suits elastic PaaS or custom IaaS clusters."),
}

TRAFFIC_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "steady": (12, 12, 14, "Steady traffic allows predictable planning across models."),
    "bursty": (10, 20, 14, "Bursty spikes benefit from elastic PaaS/SaaS scaling."),
    "unpredictable": (10, 18, 18, "Unpredictable demand favors hands-off elasticity."),
    "global_high": (22, 16, 8, "Global high-volume routing often requires custom IaaS/CDN control."),
}

SECURITY_WEIGHTS: Dict[str, Tuple[int, int, int, str]] = {
    "low": (6, 12, 16, "Standard security allows turnkey SaaS protections."),
    "medium": (12, 18, 12, "Balanced compliance fits managed PaaS with built-in TLS/patching."),
    "high": (24, 12, 4, "Strict compliance/isolation favors customizable IaaS VPC controls."),
}


def _add_factor(
    scores: Dict[ModelKey, float],
    breakdowns: Dict[ModelKey, List[Dict[str, Any]]],
    factor_name: str,
    iaas_pts: float,
    paas_pts: float,
    saas_pts: float,
    reason: str,
) -> None:
    for key, pts in (("IaaS", iaas_pts), ("PaaS", paas_pts), ("SaaS", saas_pts)):
        scores[key] += pts
        breakdowns[key].append({"factor": factor_name, "points": pts, "reason": reason})


def _compute_dna_profile(req: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generate 6 normalized 0–100 Cloud DNA dimensions with transparent formulas."""
    level_map = {"low": 30, "medium": 65, "high": 94}
    exp_map = {"beginner": 25, "intermediate": 62, "advanced": 92}

    users = req["expected_users"]
    budget = req["monthly_budget"]
    storage = req["storage_gb"]

    scalability_score = min(
        100,
        round(
            level_map[req["scalability_requirement"]] * 0.65
            + (35 if users > 10_000 else 24 if users > 1_000 else 14)
        ),
    )
    control_score = min(
        100,
        round(
            level_map[req["infrastructure_control"]] * 0.72
            + exp_map[req["technical_expertise"]] * 0.28
        ),
    )
    simplicity_score = max(
        15,
        min(
            100,
            round(115 - control_score * 0.55 - (exp_map[req["technical_expertise"]] * 0.32)),
        ),
    )
    security_score = min(
        100,
        round(
            level_map[req["security_requirement"]] * 0.80
            + (18 if req["application_type"] in ("ecommerce", "ai_ml", "data_analytics") else 10)
        ),
    )
    # Cost efficiency prioritizes high value relative to budget constraints
    if budget <= 75:
        cost_eff_score = 92
    elif budget <= 300:
        cost_eff_score = 78
    elif budget <= 1000:
        cost_eff_score = 64
    else:
        cost_eff_score = 52
    if storage > 500:
        cost_eff_score = min(98, cost_eff_score + 6)

    flexibility_score = min(
        100,
        round(
            control_score * 0.45
            + scalability_score * 0.35
            + (20 if req["expected_traffic"] in ("bursty", "global_high") else 10)
        ),
    )

    return [
        {
            "axis": "Scalability",
            "score": scalability_score,
            "explanation": f"Derived from '{req['scalability_requirement']}' scaling need and {users:,} expected users.",
        },
        {
            "axis": "Cost Efficiency",
            "score": cost_eff_score,
            "explanation": f"Reflects budget sensitivity (${budget:,.0f}/mo) and {storage:g} GB storage footprint.",
        },
        {
            "axis": "Control",
            "score": control_score,
            "explanation": f"Weighted from '{req['infrastructure_control']}' control need & '{req['technical_expertise']}' expertise.",
        },
        {
            "axis": "Simplicity",
            "score": simplicity_score,
            "explanation": "Inverse of infrastructure control & ops burden; higher favors PaaS/SaaS.",
        },
        {
            "axis": "Security",
            "score": security_score,
            "explanation": f"Based on '{req['security_requirement']}' security posture and workload category.",
        },
        {
            "axis": "Flexibility",
            "score": flexibility_score,
            "explanation": f"Blends control, scaling, and '{req['expected_traffic']}' traffic adaptability.",
        },
    ]


def generate_recommendation(req: Dict[str, Any]) -> Dict[str, Any]:
    """Run deterministic rule-based scoring and return complete explanation payload."""
    scores: Dict[ModelKey, float] = {"IaaS": 0.0, "PaaS": 0.0, "SaaS": 0.0}
    breakdowns: Dict[ModelKey, List[Dict[str, Any]]] = {"IaaS": [], "PaaS": [], "SaaS": []}

    # 1. Application type
    i, p, s, reason = APP_TYPE_WEIGHTS[req["application_type"]]
    _add_factor(scores, breakdowns, "Application Type", i, p, s, reason)

    # 2. Technical expertise
    i, p, s, reason = EXPERTISE_WEIGHTS[req["technical_expertise"]]
    _add_factor(scores, breakdowns, "Technical Expertise", i, p, s, reason)

    # 3. Infrastructure control
    i, p, s, reason = CONTROL_WEIGHTS[req["infrastructure_control"]]
    _add_factor(scores, breakdowns, "Infrastructure Control", i, p, s, reason)

    # 4. Scalability requirement
    i, p, s, reason = SCALABILITY_WEIGHTS[req["scalability_requirement"]]
    _add_factor(scores, breakdowns, "Scalability Need", i, p, s, reason)

    # 5. Expected traffic pattern
    i, p, s, reason = TRAFFIC_WEIGHTS[req["expected_traffic"]]
    _add_factor(scores, breakdowns, "Traffic Pattern", i, p, s, reason)

    # 6. Security requirement
    i, p, s, reason = SECURITY_WEIGHTS[req["security_requirement"]]
    _add_factor(scores, breakdowns, "Security Posture", i, p, s, reason)

    # 7. Expected users
    users = req["expected_users"]
    if users <= 500:
        _add_factor(scores, breakdowns, "User Scale", 4, 14, 16, "Small audience maximizes value from turnkey SaaS/PaaS.")
    elif users <= 10_000:
        _add_factor(scores, breakdowns, "User Scale", 8, 18, 10, "Growing user base balances cost & velocity on PaaS.")
    elif users <= 100_000:
        _add_factor(scores, breakdowns, "User Scale", 16, 16, 6, "Medium-large scale can leverage elastic PaaS or tuned IaaS.")
    else:
        _add_factor(scores, breakdowns, "User Scale", 22, 12, 2, "Very high user count improves unit economics on IaaS.")

    # 8. Monthly budget
    budget = req["monthly_budget"]
    if budget <= 50:
        _add_factor(scores, breakdowns, "Monthly Budget", 2, 16, 12, "Tight budget favors free-tier PaaS or low-cost starter SaaS.")
    elif budget <= 300:
        _add_factor(scores, breakdowns, "Monthly Budget", 8, 16, 14, "Moderate budget unlocks reliable managed PaaS or SaaS plans.")
    else:
        _add_factor(scores, breakdowns, "Monthly Budget", 16, 14, 10, "Higher budget supports dedicated IaaS clusters & redundancy.")

    # 9. Storage footprint
    storage = req["storage_gb"]
    if storage >= 1000:
        _add_factor(scores, breakdowns, "Storage Footprint", 16, 8, 4, "Large (>1 TB) datasets benefit from direct IaaS storage tiering.")
    elif storage >= 100:
        _add_factor(scores, breakdowns, "Storage Footprint", 8, 12, 8, "Moderate storage integrates smoothly with managed PaaS/object stores.")
    else:
        _add_factor(scores, breakdowns, "Storage Footprint", 4, 10, 12, "Compact storage fits comfortably within SaaS/PaaS tiers.")

    # Calculate deterministic match percentages scaled cleanly against theoretical max
    max_possible = 186.0
    model_meta = get_service_model_map()

    ranked_keys = sorted(scores.keys(), key=lambda k: scores[k], reverse=True)
    top_model: ModelKey = ranked_keys[0]
    runner_up: ModelKey = ranked_keys[1]

    models_out: List[Dict[str, Any]] = []
    for key in ranked_keys:
        raw = round(scores[key], 1)
        pct = round(min(98.0, max(18.0, (raw / max_possible) * 100.0 + 10.0)), 1)
        est_cost = quick_estimate_for_model(
            key,
            expected_users=users,
            storage_gb=storage,
            scalability_requirement=req["scalability_requirement"],
        )
        meta = model_meta[key]

        # Build concise suitability sentence from top-scoring factors
        top_factors = sorted(breakdowns[key], key=lambda f: f["points"], reverse=True)[:2]
        suitability = (
            f"Scores strongly on {top_factors[0]['factor'].lower()} and "
            f"{top_factors[1]['factor'].lower()} for your workload."
        )

        models_out.append(
            {
                "model": key,
                "raw_score": raw,
                "match_percentage": pct,
                "suitability": suitability,
                "pros": meta["pros"],
                "cons": meta["cons"],
                "best_for": meta["use_cases"],
                "responsibility_summary": meta["maintenance_responsibility"],
                "estimated_monthly_cost": est_cost,
                "score_breakdown": breakdowns[key],
            }
        )

    winner_detail = models_out[0]
    runner_detail = models_out[1]
    gap = round(winner_detail["match_percentage"] - runner_detail["match_percentage"], 1)

    # Generate clear top reasons explaining why the winner beat the alternatives
    top_reasons = [
        f"{f['factor']}: {f['reason']}"
        for f in sorted(breakdowns[top_model], key=lambda x: x["points"], reverse=True)[:4]
    ]

    summary = (
        f"{top_model} ({model_meta[top_model]['name']}) is the strongest fit for "
        f"'{req['project_name']}' with a {winner_detail['match_percentage']}% deterministic match score, "
        f"outscoring {runner_up} by {gap} percentage points."
    )

    alternatives_note = (
        f"Runner-up {runner_up} ({runner_detail['match_percentage']}%) is a viable alternative if your "
        f"priorities shift toward {model_meta[runner_up]['tagline'].lower()}"
    )

    return {
        "project_name": req["project_name"],
        "recommended_model": top_model,
        "confidence_score": winner_detail["match_percentage"],
        "summary": summary,
        "reasons": top_reasons,
        "alternatives_note": alternatives_note,
        "models": models_out,
        "dna_profile": _compute_dna_profile(req),
        "estimated_monthly_cost": winner_detail["estimated_monthly_cost"],
        "pricing_notice": PRICING_NOTICE,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
