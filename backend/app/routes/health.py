"""Mandatory publicly accessible GET /health endpoint."""
from __future__ import annotations

from fastapi import APIRouter

from app.config import detect_commit_sha, settings
from app.schemas import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return HTTP 200 with required Cloud Hackathon 2026 metadata."""
    return HealthResponse(
        status="ok",
        roll_no=settings.student_roll_no,
        problem=settings.problem_number,
        commit=detect_commit_sha(),
    )
