"""POST /api/recommend — Cloud DNA Profiler & Cloud Match Engine."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends

from app.auth.security import get_optional_user
from app.db.store import store
from app.engine.recommender import generate_recommendation
from app.schemas import RecommendRequest, RecommendResponse

router = APIRouter(prefix="/api", tags=["Recommendations"])


@router.post("/recommend", response_model=RecommendResponse)
def recommend(
    payload: RecommendRequest,
    current_user: Optional[dict] = Depends(get_optional_user),
) -> RecommendResponse:
    """Score IaaS, PaaS, and SaaS deterministically from workload requirements.

    Works publicly for interactive demos; saves automatically to the user's
    history when authenticated and `save_to_history=true`.
    """
    requirements = payload.model_dump(exclude={"save_to_history"})
    result = generate_recommendation(requirements)

    saved_id: Optional[str] = None
    saved = False
    if current_user and payload.save_to_history:
        record = store.save_recommendation(current_user["id"], requirements, result)
        saved_id = record["id"]
        saved = True

    return RecommendResponse(id=saved_id, saved=saved, **result)
