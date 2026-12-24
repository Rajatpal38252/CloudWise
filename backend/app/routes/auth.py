"""Authentication routes supporting Supabase Auth and local SQLite mode."""
from __future__ import annotations

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.security import create_access_token, get_current_user
from app.config import settings
from app.db.store import LocalSQLiteStore, SupabaseRestStore, store, verify_password
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest) -> AuthResponse:
    if isinstance(store, SupabaseRestStore):
        with httpx.Client(timeout=12.0) as client:
            resp = client.post(
                f"{settings.supabase_url}/auth/v1/signup",
                headers={"apikey": settings.supabase_anon_key, "Content-Type": "application/json"},
                json={
                    "email": payload.email,
                    "password": payload.password,
                    "data": {"full_name": payload.full_name},
                },
            )
        if resp.status_code not in (200, 201):
            err = resp.json().get("msg") or resp.json().get("error_description") or "Registration failed."
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err)
        data = resp.json()
        supa_user = data.get("user") or data
        token = data.get("access_token")
        if not token:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail="Account created. Please confirm your email address before logging in.",
            )
        profile = store.ensure_profile(supa_user["id"], payload.email, payload.full_name)
        return AuthResponse(
            access_token=token,
            auth_provider="supabase",
            user=UserOut(**profile),
        )

    assert isinstance(store, LocalSQLiteStore)
    if store.get_user_by_email(payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
    user = store.create_user(payload.email, payload.password, payload.full_name)
    token = create_access_token(user)
    return AuthResponse(access_token=token, auth_provider="local", user=UserOut(**user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    if isinstance(store, SupabaseRestStore):
        with httpx.Client(timeout=12.0) as client:
            resp = client.post(
                f"{settings.supabase_url}/auth/v1/token?grant_type=password",
                headers={"apikey": settings.supabase_anon_key, "Content-Type": "application/json"},
                json={"email": payload.email, "password": payload.password},
            )
        if resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        data = resp.json()
        supa_user = data["user"]
        profile = store.get_user_by_id(supa_user["id"]) or store.ensure_profile(
            supa_user["id"],
            supa_user["email"],
            supa_user.get("user_metadata", {}).get("full_name") or supa_user["email"].split("@")[0],
        )
        return AuthResponse(
            access_token=data["access_token"],
            auth_provider="supabase",
            user=UserOut(**profile),
        )

    assert isinstance(store, LocalSQLiteStore)
    record = store.get_user_by_email(payload.email)
    if not record or not verify_password(payload.password, record["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    user = {
        "id": record["id"],
        "email": record["email"],
        "full_name": record["full_name"],
        "role": record["role"],
        "preferred_theme": record["preferred_theme"],
        "created_at": record["created_at"],
    }
    token = create_access_token(user)
    return AuthResponse(access_token=token, auth_provider="local", user=UserOut(**user))


@router.post("/logout")
def logout() -> dict:
    """Stateless JWT logout endpoint; client removes stored token."""
    return {"status": "ok", "message": "Signed out successfully."}


@router.get("/me", response_model=UserOut)
def me(current_user: dict = Depends(get_current_user)) -> UserOut:
    return UserOut(**current_user)
