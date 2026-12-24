"""Unified data store for CloudWise (Supabase REST API + SQLite local fallback).

Every user-owned record query enforces strict `user_id` ownership so users can
never read or delete another user's recommendations, cost estimates, or reports.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx

from app.config import settings


def hash_password(password: str) -> str:
    """Hash password with salted PBKDF2-HMAC-SHA256 (stdlib, zero C deps)."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200_000)
    return f"pbkdf2_sha256$200000${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification against a stored PBKDF2 hash."""
    try:
        algo, rounds_str, salt, hex_hash = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), int(rounds_str)
        )
        return hmac.compare_digest(dk.hex(), hex_hash)
    except Exception:
        return False


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class LocalSQLiteStore:
    """Zero-config SQLite store mirroring the Supabase PostgreSQL schema."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_schema(self) -> None:
        with self._conn() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS profiles (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    full_name TEXT NOT NULL DEFAULT '',
                    role TEXT NOT NULL DEFAULT 'user',
                    preferred_theme TEXT NOT NULL DEFAULT 'dark',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS recommendations (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
                    project_name TEXT NOT NULL,
                    recommended_model TEXT NOT NULL,
                    confidence_score REAL NOT NULL,
                    requirements TEXT NOT NULL,
                    scores TEXT NOT NULL,
                    dna_profile TEXT NOT NULL,
                    explanation TEXT NOT NULL,
                    estimated_monthly_cost REAL NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_rec_user ON recommendations(user_id, created_at DESC);

                CREATE TABLE IF NOT EXISTS cost_estimates (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
                    recommendation_id TEXT REFERENCES recommendations(id) ON DELETE SET NULL,
                    scenario_name TEXT NOT NULL,
                    inputs TEXT NOT NULL,
                    monthly_total REAL NOT NULL,
                    annual_total REAL NOT NULL,
                    breakdown TEXT NOT NULL,
                    provider_comparison TEXT NOT NULL,
                    optimization_tips TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_cost_user ON cost_estimates(user_id, created_at DESC);

                CREATE TABLE IF NOT EXISTS reports (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
                    recommendation_id TEXT REFERENCES recommendations(id) ON DELETE SET NULL,
                    cost_estimate_id TEXT REFERENCES cost_estimates(id) ON DELETE SET NULL,
                    title TEXT NOT NULL,
                    format TEXT NOT NULL DEFAULT 'html',
                    storage_path TEXT,
                    payload TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_rep_user ON reports(user_id, created_at DESC);
                """
            )

    def create_user(self, email: str, password: str, full_name: str, role: str = "user") -> Dict[str, Any]:
        user_id = str(uuid.uuid4())
        now = _now_iso()
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO profiles (id, email, password_hash, full_name, role, preferred_theme, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, 'dark', ?, ?)
                """,
                (user_id, email.lower(), hash_password(password), full_name.strip(), role, now, now),
            )
        return {
            "id": user_id,
            "email": email.lower(),
            "full_name": full_name.strip(),
            "role": role,
            "preferred_theme": "dark",
            "created_at": now,
        }

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        with self._conn() as conn:
            row = conn.execute("SELECT * FROM profiles WHERE email = ?", (email.lower(),)).fetchone()
        return dict(row) if row else None

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT id, email, full_name, role, preferred_theme, created_at FROM profiles WHERE id = ?",
                (user_id,),
            ).fetchone()
        return dict(row) if row else None

    def save_recommendation(self, user_id: str, requirements: Dict[str, Any], result: Dict[str, Any]) -> Dict[str, Any]:
        rec_id = str(uuid.uuid4())
        now = result.get("created_at") or _now_iso()
        explanation = {
            "summary": result["summary"],
            "reasons": result["reasons"],
            "alternatives_note": result["alternatives_note"],
            "pricing_notice": result["pricing_notice"],
        }
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO recommendations (
                    id, user_id, project_name, recommended_model, confidence_score,
                    requirements, scores, dna_profile, explanation, estimated_monthly_cost,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rec_id,
                    user_id,
                    result["project_name"],
                    result["recommended_model"],
                    result["confidence_score"],
                    json.dumps(requirements),
                    json.dumps(result["models"]),
                    json.dumps(result["dna_profile"]),
                    json.dumps(explanation),
                    result["estimated_monthly_cost"],
                    now,
                    now,
                ),
            )
        return self._format_rec_row(
            {
                "id": rec_id,
                "user_id": user_id,
                "project_name": result["project_name"],
                "recommended_model": result["recommended_model"],
                "confidence_score": result["confidence_score"],
                "requirements": json.dumps(requirements),
                "scores": json.dumps(result["models"]),
                "dna_profile": json.dumps(result["dna_profile"]),
                "explanation": json.dumps(explanation),
                "estimated_monthly_cost": result["estimated_monthly_cost"],
                "created_at": now,
                "updated_at": now,
            }
        )

    def _format_rec_row(self, row: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "user_id": row["user_id"],
            "project_name": row["project_name"],
            "recommended_model": row["recommended_model"],
            "confidence_score": row["confidence_score"],
            "requirements": json.loads(row["requirements"]) if isinstance(row["requirements"], str) else row["requirements"],
            "scores": json.loads(row["scores"]) if isinstance(row["scores"], str) else row["scores"],
            "dna_profile": json.loads(row["dna_profile"]) if isinstance(row["dna_profile"], str) else row["dna_profile"],
            "explanation": json.loads(row["explanation"]) if isinstance(row["explanation"], str) else row["explanation"],
            "estimated_monthly_cost": row["estimated_monthly_cost"],
            "created_at": row["created_at"],
        }

    def list_recommendations(self, user_id: str) -> List[Dict[str, Any]]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
                (user_id,),
            ).fetchall()
        return [self._format_rec_row(dict(r)) for r in rows]

    def get_recommendation(self, user_id: str, rec_id: str) -> Optional[Dict[str, Any]]:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM recommendations WHERE id = ? AND user_id = ?",
                (rec_id, user_id),
            ).fetchone()
        return self._format_rec_row(dict(row)) if row else None

    def delete_recommendation(self, user_id: str, rec_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute(
                "DELETE FROM recommendations WHERE id = ? AND user_id = ?",
                (rec_id, user_id),
            )
            return cur.rowcount > 0

    def save_cost_estimate(
        self, user_id: str, inputs: Dict[str, Any], result: Dict[str, Any], recommendation_id: Optional[str] = None
    ) -> Dict[str, Any]:
        est_id = str(uuid.uuid4())
        now = result.get("created_at") or _now_iso()
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO cost_estimates (
                    id, user_id, recommendation_id, scenario_name, inputs,
                    monthly_total, annual_total, breakdown, provider_comparison,
                    optimization_tips, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    est_id,
                    user_id,
                    recommendation_id,
                    result["scenario_name"],
                    json.dumps(inputs),
                    result["monthly_total"],
                    result["annual_total"],
                    json.dumps(result["breakdown"]),
                    json.dumps(result["provider_comparison"]),
                    json.dumps(result["optimization_suggestions"]),
                    now,
                    now,
                ),
            )
        return {
            "id": est_id,
            "user_id": user_id,
            "recommendation_id": recommendation_id,
            "scenario_name": result["scenario_name"],
            "inputs": inputs,
            "monthly_total": result["monthly_total"],
            "annual_total": result["annual_total"],
            "breakdown": result["breakdown"],
            "provider_comparison": result["provider_comparison"],
            "optimization_tips": result["optimization_suggestions"],
            "created_at": now,
        }

    def _format_cost_row(self, row: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "user_id": row["user_id"],
            "recommendation_id": row["recommendation_id"],
            "scenario_name": row["scenario_name"],
            "inputs": json.loads(row["inputs"]) if isinstance(row["inputs"], str) else row["inputs"],
            "monthly_total": row["monthly_total"],
            "annual_total": row["annual_total"],
            "breakdown": json.loads(row["breakdown"]) if isinstance(row["breakdown"], str) else row["breakdown"],
            "provider_comparison": json.loads(row["provider_comparison"]) if isinstance(row["provider_comparison"], str) else row["provider_comparison"],
            "optimization_tips": json.loads(row["optimization_tips"]) if isinstance(row["optimization_tips"], str) else row["optimization_tips"],
            "created_at": row["created_at"],
        }

    def list_cost_estimates(self, user_id: str) -> List[Dict[str, Any]]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM cost_estimates WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
                (user_id,),
            ).fetchall()
        return [self._format_cost_row(dict(r)) for r in rows]

    def get_cost_estimate(self, user_id: str, est_id: str) -> Optional[Dict[str, Any]]:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM cost_estimates WHERE id = ? AND user_id = ?",
                (est_id, user_id),
            ).fetchone()
        return self._format_cost_row(dict(row)) if row else None

    def delete_cost_estimate(self, user_id: str, est_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute(
                "DELETE FROM cost_estimates WHERE id = ? AND user_id = ?",
                (est_id, user_id),
            )
            return cur.rowcount > 0

    def save_report(
        self,
        user_id: str,
        title: str,
        fmt: str,
        payload: Dict[str, Any],
        recommendation_id: Optional[str] = None,
        cost_estimate_id: Optional[str] = None,
        storage_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        rep_id = str(uuid.uuid4())
        now = _now_iso()
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO reports (id, user_id, recommendation_id, cost_estimate_id, title, format, storage_path, payload, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (rep_id, user_id, recommendation_id, cost_estimate_id, title, fmt, storage_path, json.dumps(payload), now),
            )
        return {
            "id": rep_id,
            "user_id": user_id,
            "recommendation_id": recommendation_id,
            "cost_estimate_id": cost_estimate_id,
            "title": title,
            "format": fmt,
            "storage_path": storage_path,
            "payload": payload,
            "created_at": now,
        }

    def list_reports(self, user_id: str) -> List[Dict[str, Any]]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
                (user_id,),
            ).fetchall()
        return [
            {
                **dict(r),
                "payload": json.loads(r["payload"]) if isinstance(r["payload"], str) else r["payload"],
            }
            for r in rows
        ]

    def get_report(self, user_id: str, rep_id: str) -> Optional[Dict[str, Any]]:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM reports WHERE id = ? AND user_id = ?",
                (rep_id, user_id),
            ).fetchone()
        if not row:
            return None
        d = dict(row)
        d["payload"] = json.loads(d["payload"]) if isinstance(d["payload"], str) else d["payload"]
        return d

    def delete_report(self, user_id: str, rep_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute(
                "DELETE FROM reports WHERE id = ? AND user_id = ?",
                (rep_id, user_id),
            )
            return cur.rowcount > 0


class SupabaseRestStore:
    """Production store backed by Supabase PostgreSQL (via PostgREST) & Storage."""

    def __init__(self) -> None:
        self.base_url = settings.supabase_url
        self.service_key = settings.supabase_service_role_key
        self.bucket = settings.supabase_storage_bucket

    def _headers(self, prefer: Optional[str] = None) -> Dict[str, str]:
        h = {
            "apikey": self.service_key,
            "Content-Type": "application/json",
        }
        # Legacy JWT service_role keys require Authorization: Bearer; newer sb_secret_ keys use apikey only.
        if self.service_key.count(".") == 2:
            h["Authorization"] = f"Bearer {self.service_key}"
        if prefer:
            h["Prefer"] = prefer
        return h

    def _rest(self, method: str, path: str, **kwargs: Any) -> httpx.Response:
        with httpx.Client(timeout=12.0) as client:
            return client.request(
                method,
                f"{self.base_url}/rest/v1/{path}",
                headers=kwargs.pop("headers", self._headers()),
                **kwargs,
            )

    def ensure_profile(self, user_id: str, email: str, full_name: str, role: str = "user") -> Dict[str, Any]:
        payload = {"id": user_id, "email": email, "full_name": full_name, "role": role}
        resp = self._rest(
            "POST",
            "profiles",
            headers=self._headers("resolution=merge-duplicates,return=representation"),
            json=payload,
        )
        if resp.status_code in (200, 201) and resp.json():
            return resp.json()[0]
        return {**payload, "preferred_theme": "dark", "created_at": _now_iso()}

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        resp = self._rest("GET", f"profiles?id=eq.{user_id}&select=id,email,full_name,role,preferred_theme,created_at")
        if resp.status_code == 200 and resp.json():
            return resp.json()[0]
        return None

    def save_recommendation(self, user_id: str, requirements: Dict[str, Any], result: Dict[str, Any]) -> Dict[str, Any]:
        payload = {
            "user_id": user_id,
            "project_name": result["project_name"],
            "recommended_model": result["recommended_model"],
            "confidence_score": result["confidence_score"],
            "requirements": requirements,
            "scores": result["models"],
            "dna_profile": result["dna_profile"],
            "explanation": {
                "summary": result["summary"],
                "reasons": result["reasons"],
                "alternatives_note": result["alternatives_note"],
                "pricing_notice": result["pricing_notice"],
            },
            "estimated_monthly_cost": result["estimated_monthly_cost"],
        }
        resp = self._rest("POST", "recommendations", headers=self._headers("return=representation"), json=payload)
        resp.raise_for_status()
        return resp.json()[0]

    def list_recommendations(self, user_id: str) -> List[Dict[str, Any]]:
        resp = self._rest("GET", f"recommendations?user_id=eq.{user_id}&order=created_at.desc&limit=50")
        resp.raise_for_status()
        return resp.json()

    def get_recommendation(self, user_id: str, rec_id: str) -> Optional[Dict[str, Any]]:
        resp = self._rest("GET", f"recommendations?id=eq.{rec_id}&user_id=eq.{user_id}")
        resp.raise_for_status()
        data = resp.json()
        return data[0] if data else None

    def delete_recommendation(self, user_id: str, rec_id: str) -> bool:
        resp = self._rest("DELETE", f"recommendations?id=eq.{rec_id}&user_id=eq.{user_id}", headers=self._headers("return=representation"))
        return resp.status_code == 200 and len(resp.json()) > 0

    def save_cost_estimate(
        self, user_id: str, inputs: Dict[str, Any], result: Dict[str, Any], recommendation_id: Optional[str] = None
    ) -> Dict[str, Any]:
        payload = {
            "user_id": user_id,
            "recommendation_id": recommendation_id,
            "scenario_name": result["scenario_name"],
            "inputs": inputs,
            "monthly_total": result["monthly_total"],
            "annual_total": result["annual_total"],
            "breakdown": result["breakdown"],
            "provider_comparison": result["provider_comparison"],
            "optimization_tips": result["optimization_suggestions"],
        }
        resp = self._rest("POST", "cost_estimates", headers=self._headers("return=representation"), json=payload)
        resp.raise_for_status()
        return resp.json()[0]

    def list_cost_estimates(self, user_id: str) -> List[Dict[str, Any]]:
        resp = self._rest("GET", f"cost_estimates?user_id=eq.{user_id}&order=created_at.desc&limit=50")
        resp.raise_for_status()
        return resp.json()

    def get_cost_estimate(self, user_id: str, est_id: str) -> Optional[Dict[str, Any]]:
        resp = self._rest("GET", f"cost_estimates?id=eq.{est_id}&user_id=eq.{user_id}")
        resp.raise_for_status()
        data = resp.json()
        return data[0] if data else None

    def delete_cost_estimate(self, user_id: str, est_id: str) -> bool:
        resp = self._rest("DELETE", f"cost_estimates?id=eq.{est_id}&user_id=eq.{user_id}", headers=self._headers("return=representation"))
        return resp.status_code == 200 and len(resp.json()) > 0

    def upload_report_file(self, user_id: str, filename: str, content: bytes, content_type: str) -> Optional[str]:
        storage_path = f"{user_id}/{filename}"
        try:
            upload_headers = {
                "apikey": self.service_key,
                "Content-Type": content_type,
                "x-upsert": "true",
            }
            if self.service_key.count(".") == 2:
                upload_headers["Authorization"] = f"Bearer {self.service_key}"
            with httpx.Client(timeout=12.0) as client:
                r = client.post(
                    f"{self.base_url}/storage/v1/object/{self.bucket}/{storage_path}",
                    headers=upload_headers,
                    content=content,
                )
            if r.status_code in (200, 201):
                return storage_path
        except Exception:
            pass
        return None

    def save_report(
        self,
        user_id: str,
        title: str,
        fmt: str,
        payload: Dict[str, Any],
        recommendation_id: Optional[str] = None,
        cost_estimate_id: Optional[str] = None,
        storage_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        body = {
            "user_id": user_id,
            "recommendation_id": recommendation_id,
            "cost_estimate_id": cost_estimate_id,
            "title": title,
            "format": fmt,
            "storage_path": storage_path,
            "payload": payload,
        }
        resp = self._rest("POST", "reports", headers=self._headers("return=representation"), json=body)
        resp.raise_for_status()
        return resp.json()[0]

    def list_reports(self, user_id: str) -> List[Dict[str, Any]]:
        resp = self._rest("GET", f"reports?user_id=eq.{user_id}&order=created_at.desc&limit=50")
        resp.raise_for_status()
        return resp.json()

    def get_report(self, user_id: str, rep_id: str) -> Optional[Dict[str, Any]]:
        resp = self._rest("GET", f"reports?id=eq.{rep_id}&user_id=eq.{user_id}")
        resp.raise_for_status()
        data = resp.json()
        return data[0] if data else None

    def delete_report(self, user_id: str, rep_id: str) -> bool:
        resp = self._rest("DELETE", f"reports?id=eq.{rep_id}&user_id=eq.{user_id}", headers=self._headers("return=representation"))
        return resp.status_code == 200 and len(resp.json()) > 0


# Singleton active store instance (never silently fall back in supabase/production mode)
settings.validate_runtime_settings()
store: LocalSQLiteStore | SupabaseRestStore = (
    SupabaseRestStore() if settings.database_mode == "supabase" else LocalSQLiteStore(settings.sqlite_path)
)


def seed_evaluator_account() -> None:
    """Create the dedicated limited-access evaluator test account in local mode.

    Never runs in production or Supabase mode. Seeds clearly labeled sample
    records for the evaluator account ONLY so newly registered user accounts
    always start with a clean empty state.
    """
    if (
        settings.is_production
        or isinstance(store, SupabaseRestStore)
        or not settings.enable_evaluator_seed
        or not settings.evaluator_password
    ):
        return
    if store.get_user_by_email(settings.evaluator_email):
        return

    user = store.create_user(
        email=settings.evaluator_email,
        password=settings.evaluator_password,
        full_name="Hackathon Evaluator",
        role="evaluator",
    )
    from app.engine.cost_calculator import calculate_cost_breakdown
    from app.engine.recommender import generate_recommendation

    sample_req = {
        "project_name": "Campus Event Portal (Sample)",
        "application_type": "web_app",
        "expected_users": 3500,
        "monthly_budget": 120,
        "technical_expertise": "intermediate",
        "storage_gb": 45,
        "expected_traffic": "bursty",
        "scalability_requirement": "medium",
        "infrastructure_control": "medium",
        "security_requirement": "medium",
    }
    rec = generate_recommendation(sample_req)
    saved_rec = store.save_recommendation(user["id"], sample_req, rec)

    sample_cost_in = {
        "scenario_name": "Campus Portal Launch (Sample)",
        "service_model": rec["recommended_model"],
        "monthly_active_users": 3500,
        "vcpu_cores": 2,
        "ram_gb": 4,
        "storage_gb": 45,
        "database_gb": 15,
        "database_tier": "shared",
        "bandwidth_gb": 110,
        "monthly_budget": 120,
        "monthly_growth_pct": 14,
    }
    cost = calculate_cost_breakdown(**sample_cost_in)
    store.save_cost_estimate(user["id"], sample_cost_in, cost, recommendation_id=saved_rec["id"])
