"""
Stage 7: Password hashing and CORS security helpers for SevaSync AI.

Uses `bcrypt` directly (compatible with bcrypt 5.x in Python 3.14).
Never stores or logs plaintext passwords.
"""

from __future__ import annotations

import hmac
import os

import bcrypt

_BCRYPT_PREFIXES = ("$2a$", "$2b$", "$2y$")


def is_bcrypt_hash(value: str | None) -> bool:
    return bool(value) and value.startswith(_BCRYPT_PREFIXES) and len(value) >= 59


def hash_password(plain_password: str) -> str:
    if not plain_password:
        raise ValueError("Password must not be empty.")
    password_bytes = plain_password.encode("utf-8")
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, stored_value: str) -> tuple[bool, bool]:
    """
    Verify a password against a stored value.
    Returns (is_valid, needs_rehash).
    - For bcrypt hashes: verifies via bcrypt.checkpw (needs_rehash=False).
    - For legacy plaintext rows: verifies via constant-time compare so existing
      accounts do not break, and signals needs_rehash=True so the caller upgrades
      the row to bcrypt in place.
    """
    if not plain_password or not stored_value:
        return False, False

    if is_bcrypt_hash(stored_value):
        try:
            ok = bcrypt.checkpw(
                plain_password.encode("utf-8"),
                stored_value.encode("utf-8"),
            )
            return ok, False
        except ValueError:
            return False, False

    # Legacy plaintext fallback with constant-time comparison
    ok = hmac.compare_digest(plain_password, stored_value)
    return ok, ok


def get_allowed_origins() -> list[str]:
    """
    Read trusted CORS origins from ALLOWED_ORIGINS env var (comma-separated).
    Local Vite origins are only a development default; production must configure
    its trusted frontend origins explicitly.
    """
    is_production = os.getenv("APP_ENV", "development").lower() == "production"
    raw = os.getenv("ALLOWED_ORIGINS")
    if not raw:
        if is_production:
            raise RuntimeError("ALLOWED_ORIGINS must be configured in production.")
        raw = "http://localhost:5173,http://127.0.0.1:5173"

    origins = [o.strip() for o in raw.split(",") if o.strip() and o.strip() != "*"]
    if not origins:
        if is_production:
            raise RuntimeError("ALLOWED_ORIGINS must contain at least one valid origin.")
        return ["http://localhost:5173", "http://127.0.0.1:5173"]

    if is_production and any(not origin.lower().startswith("https://") for origin in origins):
        raise RuntimeError("Production ALLOWED_ORIGINS must use HTTPS.")

    return origins
