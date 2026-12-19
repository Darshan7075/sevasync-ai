from __future__ import annotations

import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

import models
from database import get_db

_APP_ENV = os.getenv("APP_ENV", "development").lower()
_JWT_SECRET = os.getenv("JWT_SECRET", "")
if _APP_ENV == "production" and len(_JWT_SECRET) < 32:
    raise RuntimeError("JWT_SECRET must be set to at least 32 characters in production.")
if not _JWT_SECRET:
    _JWT_SECRET = secrets.token_urlsafe(32)

_TOKEN_TTL_MINUTES = int(os.getenv("JWT_TOKEN_TTL_MINUTES", "60"))
if _TOKEN_TTL_MINUTES < 1:
    raise ValueError("JWT_TOKEN_TTL_MINUTES must be a positive integer.")

_DEMO_EMAILS = {"admin@sevasync.com", "volunteer@sevasync.com"}
_bearer = HTTPBearer(auto_error=False)


def is_production_demo_email(email: str) -> bool:
    return _APP_ENV == "production" and email.lower() in _DEMO_EMAILS


def create_access_token(user: models.User) -> str:
    now = datetime.now(timezone.utc)
    claims = {
        "sub": str(user.id),
        "iat": now,
        "exp": now + timedelta(minutes=_TOKEN_TTL_MINUTES),
    }
    return jwt.encode(claims, _JWT_SECRET, algorithm="HS256")


def get_user_from_access_token(token: str | None, db: Session) -> models.User:
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")
    try:
        claims = jwt.decode(
            token,
            _JWT_SECRET,
            algorithms=["HS256"],
            options={"require": ["sub", "iat", "exp"]},
        )
        user_id = int(claims["sub"])
    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if (
        user is None
        or user.status != "approved"
        or is_production_demo_email(user.email)
    ):
        raise HTTPException(
            status_code=401,
            detail="Account is unavailable.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> models.User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return get_user_from_access_token(credentials.credentials, db)


def require_admin(
    current_user: Annotated[models.User, Depends(get_current_user)],
) -> models.User:
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required.")
    return current_user
