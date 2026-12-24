"""Automated test suite for CloudWise FastAPI backend.

Run with: pytest -v
Uses an isolated temporary SQLite database so tests never touch production data.
"""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

# Point to an isolated temp SQLite database BEFORE importing the FastAPI app
_TMP_DIR = tempfile.mkdtemp(prefix="cloudwise_test_")
os.environ["DATABASE_MODE"] = "local"
os.environ["SQLITE_PATH"] = str(Path(_TMP_DIR) / "test_cloudwise.db")
os.environ["STUDENT_ROLL_NO"] = "TEST-ROLL-2026"
os.environ["GIT_COMMIT_SHA"] = "abc123def456"
os.environ["ENABLE_EVALUATOR_SEED"] = "true"
os.environ["EVALUATOR_PASSWORD"] = "TestOnly-Isolated-Seed-2026!"
os.environ["CORS_ORIGINS"] = "http://localhost:5173,https://cloudwise-demo.vercel.app"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _register_and_token(client: TestClient, email: str, password: str = "StrongPass#2026", name: str = "Test User") -> dict:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "full_name": name},
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_health_endpoint_is_public_and_valid(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["roll_no"] == "TEST-ROLL-2026"
    assert body["problem"] == 2
    assert body["commit"] == "abc123def456"


def test_cors_header_for_allowed_origin(client: TestClient):
    res = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_service_models_endpoint(client: TestClient):
    res = client.get("/api/service-models")
    assert res.status_code == 200
    data = res.json()
    ids = [m["id"] for m in data["models"]]
    assert ids == ["IaaS", "PaaS", "SaaS"]
    assert len(data["comparison_matrix"]) >= 6
    assert "Illustrative sample pricing" in data["pricing_notice"]


def test_recommendation_engine_selects_iaas_for_ml_workload(client: TestClient):
    payload = {
        "project_name": "Custom ML Training Platform",
        "application_type": "ai_ml",
        "expected_users": 250000,
        "monthly_budget": 2500,
        "technical_expertise": "advanced",
        "storage_gb": 5000,
        "expected_traffic": "global_high",
        "scalability_requirement": "high",
        "infrastructure_control": "high",
        "security_requirement": "high",
        "save_to_history": False,
    }
    res = client.post("/api/recommend", json=payload)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["recommended_model"] == "IaaS"
    assert len(data["dna_profile"]) == 6
    assert len(data["models"]) == 3
    # Deterministic repeatability check
    res2 = client.post("/api/recommend", json=payload)
    assert res2.json()["confidence_score"] == data["confidence_score"]


def test_recommendation_engine_selects_paas_for_web_app(client: TestClient):
    res = client.post(
        "/api/recommend",
        json={
            "project_name": "Student Hackathon Web App",
            "application_type": "web_app",
            "expected_users": 2500,
            "monthly_budget": 50,
            "technical_expertise": "intermediate",
            "storage_gb": 50,
            "expected_traffic": "bursty",
            "scalability_requirement": "medium",
            "infrastructure_control": "medium",
            "security_requirement": "medium",
            "save_to_history": False,
        },
    )
    assert res.status_code == 200
    assert res.json()["recommended_model"] == "PaaS"


def test_recommendation_engine_selects_saas_for_internal_tool(client: TestClient):
    res = client.post(
        "/api/recommend",
        json={
            "project_name": "Team CRM Workflow",
            "application_type": "internal_tool",
            "expected_users": 120,
            "monthly_budget": 80,
            "technical_expertise": "beginner",
            "storage_gb": 25,
            "expected_traffic": "steady",
            "scalability_requirement": "low",
            "infrastructure_control": "low",
            "security_requirement": "low",
            "save_to_history": False,
        },
    )
    assert res.status_code == 200
    assert res.json()["recommended_model"] == "SaaS"


def test_cost_calculator_math_and_providers(client: TestClient):
    res = client.post(
        "/api/calculate-cost",
        json={
            "scenario_name": "API Production Test",
            "service_model": "PaaS",
            "monthly_active_users": 10000,
            "vcpu_cores": 4,
            "ram_gb": 8,
            "storage_gb": 200,
            "database_gb": 50,
            "database_tier": "standard",
            "bandwidth_gb": 300,
            "monthly_budget": 200,
            "monthly_growth_pct": 15,
            "save_to_history": False,
        },
    )
    assert res.status_code == 200, res.text
    data = res.json()
    breakdown_sum = round(sum(item["amount"] for item in data["breakdown"]), 2)
    assert breakdown_sum == pytest.approx(data["monthly_total"], abs=0.05)
    assert data["annual_total"] == pytest.approx(round(data["monthly_total"] * 12, 2), abs=0.05)
    assert len(data["provider_comparison"]) == 3
    assert len(data["growth_projection"]) == 12
    assert len(data["optimization_suggestions"]) >= 1
    assert data["budget_status"] == "over_budget"


def test_invalid_inputs_return_422(client: TestClient):
    assert client.post("/api/recommend", json={"application_type": "invalid_app"}).status_code == 422
    assert (
        client.post(
            "/api/calculate-cost",
            json={"vcpu_cores": -5, "ram_gb": 4, "storage_gb": 10},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register",
            json={"email": "not-an-email", "password": "short", "full_name": "A"},
        ).status_code
        == 422
    )


def test_auth_access_control_isolation_and_reports(client: TestClient):
    # Unauthenticated history must return 401
    assert client.get("/api/history").status_code == 401
    assert client.get("/api/dashboard-summary").status_code == 401

    # Register User A and User B
    auth_a = _register_and_token(client, "alice@cloudwise.test", name="Alice Dev")
    headers_a = {"Authorization": f"Bearer {auth_a['access_token']}"}
    auth_b = _register_and_token(client, "bob@cloudwise.test", name="Bob Dev")
    headers_b = {"Authorization": f"Bearer {auth_b['access_token']}"}

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"email": "alice@cloudwise.test", "password": "AnotherStrong#2026", "full_name": "Dup"},
    )
    assert dup.status_code == 409

    # Login succeeds for Alice, fails with wrong password
    ok_login = client.post(
        "/api/auth/login",
        json={"email": "alice@cloudwise.test", "password": "StrongPass#2026"},
    )
    assert ok_login.status_code == 200
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@cloudwise.test", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Alice saves a recommendation and cost estimate
    rec_res = client.post(
        "/api/recommend",
        headers=headers_a,
        json={
            "project_name": "Alice API",
            "application_type": "mobile_backend",
            "expected_users": 4000,
            "monthly_budget": 150,
            "technical_expertise": "intermediate",
            "storage_gb": 60,
            "expected_traffic": "bursty",
            "scalability_requirement": "medium",
            "infrastructure_control": "medium",
            "security_requirement": "medium",
            "save_to_history": True,
        },
    )
    assert rec_res.status_code == 200 and rec_res.json()["saved"] is True
    rec_id = rec_res.json()["id"]

    cost_res = client.post(
        "/api/calculate-cost",
        headers=headers_a,
        json={
            "scenario_name": "Alice Launch",
            "service_model": "PaaS",
            "monthly_active_users": 4000,
            "vcpu_cores": 2,
            "ram_gb": 4,
            "storage_gb": 60,
            "database_gb": 20,
            "database_tier": "shared",
            "bandwidth_gb": 120,
            "monthly_budget": 150,
            "monthly_growth_pct": 12,
            "save_to_history": True,
            "recommendation_id": rec_id,
        },
    )
    assert cost_res.status_code == 200 and cost_res.json()["saved"] is True
    cost_id = cost_res.json()["id"]

    # Bob CANNOT see Alice's history or delete Alice's records
    hist_b = client.get("/api/history", headers=headers_b).json()
    assert hist_b["recommendations"] == []
    assert hist_b["cost_estimates"] == []
    del_attempt = client.delete(f"/api/history/recommendations/{rec_id}", headers=headers_b)
    assert del_attempt.status_code == 404

    # Alice generates and downloads HTML, Markdown, and JSON reports
    for fmt, expected_ctype in (
        ("html", "text/html"),
        ("markdown", "text/markdown"),
        ("json", "application/json"),
    ):
        rep = client.post(
            "/api/reports",
            headers=headers_a,
            json={
                "title": f"Alice {fmt.upper()} Report",
                "format": fmt,
                "recommendation_id": rec_id,
                "cost_estimate_id": cost_id,
            },
        )
        assert rep.status_code == 201, rep.text
        rep_id = rep.json()["id"]

        dl = client.get(f"/api/reports/{rep_id}/download", headers=headers_a)
        assert dl.status_code == 200
        assert expected_ctype in dl.headers["content-type"]

        # Bob cannot download Alice's report
        assert client.get(f"/api/reports/{rep_id}/download", headers=headers_b).status_code == 404


def test_database_tier_none_charges_zero(client: TestClient):
    res = client.post(
        "/api/calculate-cost",
        json={
            "scenario_name": "Stateless API",
            "service_model": "PaaS",
            "monthly_active_users": 1000,
            "vcpu_cores": 1,
            "ram_gb": 2,
            "storage_gb": 10,
            "database_gb": 100,
            "database_tier": "none",
            "bandwidth_gb": 10,
            "monthly_budget": 100,
            "monthly_growth_pct": 10,
            "save_to_history": False,
        },
    )
    assert res.status_code == 200
    db_item = next(b for b in res.json()["breakdown"] if b["category"] == "Database")
    assert db_item["amount"] == 0.0


def test_whitespace_strings_and_extreme_values(client: TestClient):
    assert (
        client.post(
            "/api/recommend",
            json={
                "project_name": "   ",
                "application_type": "web_app",
                "expected_users": 100,
                "monthly_budget": 50,
                "technical_expertise": "beginner",
                "storage_gb": 10,
                "expected_traffic": "steady",
                "scalability_requirement": "low",
                "infrastructure_control": "low",
                "security_requirement": "low",
            },
        ).status_code
        == 422
    )
    extreme = client.post(
        "/api/calculate-cost",
        json={
            "scenario_name": "Enterprise Extreme",
            "service_model": "IaaS",
            "monthly_active_users": 10_000_000,
            "vcpu_cores": 128,
            "ram_gb": 512,
            "storage_gb": 50_000,
            "database_gb": 10_000,
            "database_tier": "ha",
            "bandwidth_gb": 100_000,
            "monthly_budget": 100_000,
            "monthly_growth_pct": 50,
        },
    )
    assert extreme.status_code == 200
    assert extreme.json()["monthly_total"] > 0


def test_security_headers_tampered_jwt_and_xss_escape(client: TestClient):
    h = client.get("/health")
    assert h.headers.get("x-content-type-options") == "nosniff"
    assert h.headers.get("x-frame-options") == "DENY"

    # Tampered token must return 401
    assert (
        client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code
        == 401
    )

    # Logout endpoint works
    assert client.post("/api/auth/logout").status_code == 200

    # HTML report escapes XSS script tags and includes CSP
    auth = _register_and_token(client, "xss@cloudwise.test", name="XSS Tester")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}
    rec = client.post(
        "/api/recommend",
        headers=headers,
        json={
            "project_name": "<script>alert(1)</script>",
            "application_type": "web_app",
            "expected_users": 1000,
            "monthly_budget": 100,
            "technical_expertise": "intermediate",
            "storage_gb": 20,
            "expected_traffic": "steady",
            "scalability_requirement": "medium",
            "infrastructure_control": "medium",
            "security_requirement": "medium",
            "save_to_history": True,
        },
    )
    assert rec.status_code == 200
    rep = client.post(
        "/api/reports",
        headers=headers,
        json={
            "title": "Report <script>alert(2)</script>",
            "format": "html",
            "recommendation_id": rec.json()["id"],
        },
    )
    assert rep.status_code == 201
    dl = client.get(f"/api/reports/{rep.json()['id']}/download", headers=headers)
    assert dl.status_code == 200
    assert "<script>" not in dl.text
    assert "&lt;script&gt;" in dl.text
    assert "default-src 'none'" in dl.headers.get("content-security-policy", "")


def test_production_supabase_mode_refuses_silent_sqlite_fallback():
    from app.config import Settings

    bad = Settings(
        environment="production",
        database_mode="supabase",
        supabase_url="",
        supabase_anon_key="",
        supabase_service_role_key="",
    )
    with pytest.raises(RuntimeError, match="missing environment variable"):
        bad.validate_runtime_settings()

    bad_jwt = Settings(environment="production", database_mode="local")
    with pytest.raises(RuntimeError, match="non-default JWT_SECRET"):
        bad_jwt.validate_runtime_settings()

    bad_local = Settings(
        environment="production",
        database_mode="local",
        jwt_secret="super-strong-test-secret-value-2026",
    )
    with pytest.raises(RuntimeError, match="ephemeral local SQLite"):
        bad_local.validate_runtime_settings()


def test_seeded_evaluator_account_login_and_isolation(client: TestClient):
    res = client.post(
        "/api/auth/login",
        json={"email": "evaluator@cloudwise.demo", "password": os.environ["EVALUATOR_PASSWORD"]},
    )
    assert res.status_code == 200
    tok = res.json()["access_token"]
    hist = client.get("/api/history", headers={"Authorization": f"Bearer {tok}"}).json()
    assert len(hist["recommendations"]) >= 1
    assert len(hist["cost_estimates"]) >= 1
