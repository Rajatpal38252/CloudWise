"""Authentication & JWT verification helpers for FastAPI routes."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import settings
from app.db.store import LocalSQLiteStore, SupabaseRestStore, store

bearer_scheme = HTTPBearer(auto_error=False)


def create_access_token(user: Dict[str, Any]) -> str:
    """Sign an HS256 JWT token for local-mode sessions."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "role": user.get("role", "user"),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def _verify_supabase_token(token: str) -> Optional[Dict[str, Any]]:
    """Verify a Supabase Auth JWT via secret or Supabase /auth/v1/user."""
    if settings.supabase_jwt_secret:
        try:
            payload = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
            uid = payload.get("sub")
            if uid:
                profile = store.get_user_by_id(uid)
                if profile:
                    return profile
                return {
                    "id": uid,
                    "email": payload.get("email", ""),
                    "full_name": payload.get("user_metadata", {}).get("full_name", "CloudWise User"),
                    "role": "user",
                    "preferred_theme": "dark",
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
        except jwt.PyJWTError:
            pass

    # Fallback: validate directly against Supabase Auth (supports ES256/RS256 tokens)
    if settings.supabase_url and settings.supabase_anon_key:
        try:
            with httpx.Client(timeout=8.0) as client:
                r = client.get(
                    f"{settings.supabase_url}/auth/v1/user",
                    headers={
                        "apikey": settings.supabase_anon_key,
                        "Authorization": f"Bearer {token}",
                    },
                )
            if r.status_code == 200:
                u = r.json()
                profile = store.get_user_by_id(u["id"])
                if profile:
                    return profile
                if isinstance(store, SupabaseRestStore):
                    return store.ensure_profile(
                        u["id"],
                        u.get("email", ""),
                        u.get("user_metadata", {}).get("full_name") or u.get("email", "User").split("@")[0],
                    )
        except Exception:
            pass
    return None


def _decode_token_to_user(token: str) -> Optional[Dict[str, Any]]:
    if settings.is_supabase_enabled:
        return _verify_supabase_token(token)

    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        uid = payload.get("sub")
        if not uid or not isinstance(store, LocalSQLiteStore):
            return None
        return store.get_user_by_id(uid)
    except jwt.PyJWTError:
        return None


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[Dict[str, Any]]:
    """Return authenticated user if valid Bearer token is present, else None."""
    if not credentials or credentials.scheme.lower() != "bearer":
        return None
    return _decode_token_to_user(credentials.credentials)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """Enforce authentication and return current user profile."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in to continue.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = _decode_token_to_user(credentials.credentials)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user
