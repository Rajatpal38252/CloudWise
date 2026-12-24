"""POST /api/calculate-cost — What-If Cost Simulator & Budget Radar."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends

from app.auth.security import get_optional_user
from app.db.store import store
from app.engine.cost_calculator import calculate_cost_breakdown
from app.schemas import CostRequest, CostResponse

router = APIRouter(prefix="/api", tags=["Cost Calculator"])


@router.post("/calculate-cost", response_model=CostResponse)
def calculate_cost(
    payload: CostRequest,
    current_user: Optional[dict] = Depends(get_optional_user),
) -> CostResponse:
    """Compute illustrative cloud expenditure breakdown and 12-month growth forecast."""
    inputs = payload.model_dump(exclude={"save_to_history", "recommendation_id"})
    result = calculate_cost_breakdown(**inputs)

    saved_id: Optional[str] = None
    saved = False
    if current_user and payload.save_to_history:
        record = store.save_cost_estimate(
            current_user["id"],
            inputs,
            result,
            recommendation_id=payload.recommendation_id,
        )
        saved_id = record["id"]
        saved = True

    return CostResponse(id=saved_id, saved=saved, **result)
