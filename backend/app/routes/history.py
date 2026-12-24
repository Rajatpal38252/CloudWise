"""Protected user history & dashboard analytics endpoints."""
from __future__ import annotations

from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.security import get_current_user
from app.db.store import store

router = APIRouter(prefix="/api", tags=["History & Dashboard"])


@router.get("/history")
def get_history(current_user: dict = Depends(get_current_user)) -> dict:
    """Return only the authenticated user's saved records."""
    uid = current_user["id"]
    recommendations = store.list_recommendations(uid)
    cost_estimates = store.list_cost_estimates(uid)
    reports = store.list_reports(uid)
    return {
        "recommendations": recommendations,
        "cost_estimates": cost_estimates,
        "reports": reports,
    }


@router.get("/dashboard-summary")
def get_dashboard_summary(current_user: dict = Depends(get_current_user)) -> dict:
    """Aggregate real saved metrics for the authenticated user (never fabricated)."""
    uid = current_user["id"]
    recommendations = store.list_recommendations(uid)
    cost_estimates = store.list_cost_estimates(uid)
    reports = store.list_reports(uid)

    dist_counter = Counter(r["recommended_model"] for r in recommendations)
    distribution = [
        {"model": m, "count": dist_counter.get(m, 0)} for m in ("IaaS", "PaaS", "SaaS")
    ]

    avg_monthly_cost = (
        round(sum(c["monthly_total"] for c in cost_estimates) / len(cost_estimates), 2)
        if cost_estimates
        else 0.0
    )
    latest_model = recommendations[0]["recommended_model"] if recommendations else None
    cost_trend = [
        {
            "label": (c["scenario_name"][:14] + "…") if len(c["scenario_name"]) > 15 else c["scenario_name"],
            "monthly_total": c["monthly_total"],
            "annual_total": c["annual_total"],
            "created_at": c["created_at"],
        }
        for c in reversed(cost_estimates[:8])
    ]

    return {
        "total_recommendations": len(recommendations),
        "total_cost_estimates": len(cost_estimates),
        "total_reports": len(reports),
        "average_monthly_cost": avg_monthly_cost,
        "latest_recommended_model": latest_model,
        "model_distribution": distribution,
        "cost_trend": cost_trend,
        "recent_recommendations": recommendations[:4],
        "recent_cost_estimates": cost_estimates[:4],
    }


@router.delete("/history/recommendations/{rec_id}")
def delete_recommendation(rec_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    deleted = store.delete_recommendation(current_user["id"], rec_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    return {"status": "deleted", "id": rec_id}


@router.delete("/history/cost-estimates/{est_id}")
def delete_cost_estimate(est_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    deleted = store.delete_cost_estimate(current_user["id"], est_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cost estimate not found.")
    return {"status": "deleted", "id": est_id}
