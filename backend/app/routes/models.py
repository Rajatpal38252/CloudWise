"""GET /api/service-models — Metadata, metrics, and comparison matrix."""
from __future__ import annotations

from fastapi import APIRouter

from app.engine.cost_calculator import ASSUMPTIONS_SOURCE, PRICING_NOTICE, SAMPLE_RATES
from app.engine.service_models import COMPARISON_MATRIX, SERVICE_MODELS

router = APIRouter(prefix="/api", tags=["Service Models"])


@router.get("/service-models")
def get_service_models() -> dict:
    """Return structured comparison details for IaaS, PaaS, and SaaS."""
    return {
        "models": SERVICE_MODELS,
        "comparison_matrix": COMPARISON_MATRIX,
        "pricing_notice": PRICING_NOTICE,
        "assumptions_source": ASSUMPTIONS_SOURCE,
        "sample_rates": SAMPLE_RATES,
    }
