"""CloudWise FastAPI Application Entrypoint.

Course: Fundamental Cloud Computing (25VA302) | Problem 2
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db.store import seed_evaluator_account
from app.routes import auth, cost, health, history, models, recommend, reports


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Validate runtime settings and seed local evaluator account in dev mode only."""
    settings.validate_runtime_settings()
    seed_evaluator_account()
    yield


app = FastAPI(
    title="CloudWise API",
    description=(
        "Cloud Service Model and Cost Advisor REST API. "
        "Transparent rule-based IaaS/PaaS/SaaS recommendations and illustrative multi-cloud cost estimates."
    ),
    version=settings.app_version,
    lifespan=lifespan,
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None,
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Public mandatory health check
app.include_router(health.router)

# REST API endpoints
app.include_router(auth.router)
app.include_router(recommend.router)
app.include_router(cost.router)
app.include_router(models.router)
app.include_router(history.router)
app.include_router(reports.router)


@app.get("/")
def root() -> dict:
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "problem": settings.problem_number,
        "docs": "/docs",
        "health": "/health",
        "database_mode": "supabase" if settings.is_supabase_enabled else "local_sqlite",
    }
