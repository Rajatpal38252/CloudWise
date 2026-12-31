"""Environment configuration for CloudWise backend.

Reads settings from environment variables (never hardcoded secrets).
Detects the deployed Git commit SHA from Render, GitHub Actions, or local git.
"""
from __future__ import annotations

import os
import subprocess
from dataclasses import dataclass, field
from pathlib import Path
from typing import List

from dotenv import load_dotenv

# Load backend/.env if present (local development only)
_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_DIR / ".env")


def detect_commit_sha() -> str:
    """Return the real deployed Git commit SHA from environment or git repo.

    Never fabricates a commit hash. Returns "unknown" if unavailable.
    """
    for env_key in ("RENDER_GIT_COMMIT", "GIT_COMMIT_SHA", "GITHUB_SHA", "VERCEL_GIT_COMMIT_SHA"):
        val = os.getenv(env_key, "").strip()
        if val:
            return val[:12]

    try:
        result = subprocess.run(
            ["git", "rev-parse", "--short=12", "HEAD"],
            cwd=str(_BACKEND_DIR),
            capture_output=True,
            text=True,
            timeout=2,
            check=True,
        )
        sha = result.stdout.strip()
        if sha:
            return sha
    except Exception:
        pass

    return "unknown"


def _parse_origins(raw: str) -> List[str]:
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip() and o.strip() != "*"]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


_DEV_JWT_FALLBACK = "dev-only-change-in-production-cloudwise-secret-key"


@dataclass(frozen=True)
class Settings:
    app_name: str = "CloudWise API"
    app_version: str = "1.0.0"
    environment: str = field(
        default_factory=lambda: (
            "production"
            if os.getenv("RENDER", "").strip().lower() == "true"
            or os.getenv("ENVIRONMENT", "").strip().lower() == "production"
            or os.getenv("VERCEL", "").strip() == "1"
            else "development"
        )
    )
    student_roll_no: str = field(
        default_factory=lambda: os.getenv("STUDENT_ROLL_NO", "INSERT_UNIVERSITY_ROLL_NUMBER").strip()
    )
    student_name: str = field(
        default_factory=lambda: os.getenv("STUDENT_NAME", "INSERT_STUDENT_NAME").strip()
    )
    problem_number: int = field(default_factory=lambda: int(os.getenv("PROBLEM_NUMBER", "2")))
    database_mode: str = field(default_factory=lambda: os.getenv("DATABASE_MODE", "local").strip().lower())
    sqlite_path: str = field(
        default_factory=lambda: os.getenv("SQLITE_PATH", str(_BACKEND_DIR / "cloudwise_local.db"))
    )
    jwt_secret: str = field(default_factory=lambda: os.getenv("JWT_SECRET", _DEV_JWT_FALLBACK))
    jwt_expire_minutes: int = field(default_factory=lambda: int(os.getenv("JWT_EXPIRE_MINUTES", "1440")))
    cors_origins: List[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        )
    )
    supabase_url: str = field(default_factory=lambda: os.getenv("SUPABASE_URL", "").strip().rstrip("/"))
    supabase_anon_key: str = field(default_factory=lambda: os.getenv("SUPABASE_ANON_KEY", "").strip())
    supabase_service_role_key: str = field(
        default_factory=lambda: os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    )
    supabase_jwt_secret: str = field(default_factory=lambda: os.getenv("SUPABASE_JWT_SECRET", "").strip())
    supabase_storage_bucket: str = field(
        default_factory=lambda: os.getenv("SUPABASE_STORAGE_BUCKET", "cloudwise-reports").strip()
    )
    enable_evaluator_seed: bool = field(
        default_factory=lambda: os.getenv("ENABLE_EVALUATOR_SEED", "true").strip().lower() == "true"
    )
    evaluator_email: str = field(
        default_factory=lambda: os.getenv("EVALUATOR_EMAIL", "evaluator@cloudwise.demo").strip().lower()
    )
    evaluator_password: str = field(
        default_factory=lambda: os.getenv("EVALUATOR_PASSWORD", "").strip()
    )

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def is_supabase_enabled(self) -> bool:
        return (
            self.database_mode == "supabase"
            and bool(self.supabase_url)
            and bool(self.supabase_service_role_key)
        )

    def validate_runtime_settings(self) -> None:
        """Fail fast instead of silently falling back to insecure defaults."""
        if self.database_mode not in ("local", "supabase"):
            raise RuntimeError(
                f"Invalid DATABASE_MODE='{self.database_mode}'. Expected 'local' or 'supabase'."
            )
        if self.database_mode == "supabase":
            missing = [
                name
                for name, val in (
                    ("SUPABASE_URL", self.supabase_url),
                    ("SUPABASE_ANON_KEY", self.supabase_anon_key),
                    ("SUPABASE_SERVICE_ROLE_KEY", self.supabase_service_role_key),
                )
                if not val
            ]
            if missing:
                raise RuntimeError(
                    "DATABASE_MODE=supabase requires missing environment variable(s): "
                    + ", ".join(missing)
                    + ". Refusing to silently fall back to local SQLite."
                )
        elif self.is_production and self.jwt_secret == _DEV_JWT_FALLBACK:
            raise RuntimeError(
                "Production runtime requires a strong non-default JWT_SECRET."
            )
        if self.is_production and self.database_mode == "local":
            raise RuntimeError(
                "Refusing to start production server in ephemeral local SQLite mode. "
                "Set DATABASE_MODE=supabase and configure Supabase credentials."
            )


settings = Settings()
