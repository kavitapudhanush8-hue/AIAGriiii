"""
Authentication API endpoints (Phase 8).
Implements user registration and login using SQLite, salted PBKDF2-SHA256
password hashing, and HMAC-SHA256 signed JWT tokens.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.database import get_connection

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=200)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=200)
    password: str = Field(..., min_length=1, max_length=128)


def _hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _create_jwt(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    h_b64 = _b64url(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    p_b64 = _b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{h_b64}.{p_b64}".encode("ascii")
    sig = hmac.new(settings.secret_key.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{h_b64}.{p_b64}.{_b64url(sig)}"


@router.post("/register")
async def register(req: RegisterRequest):
    """Register a new farmer account in SQLite."""
    email = req.email.strip().lower()
    salt = secrets.token_hex(16)
    pw_hash = _hash_password(req.password, salt)
    now = time.strftime("%Y-%m-%dT%H:%M:%S")

    conn = get_connection()
    try:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        cur = conn.execute(
            "INSERT INTO users (email, name, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)",
            (email, req.name.strip(), pw_hash, salt, now),
        )
        conn.commit()
        user_id = cur.lastrowid
    finally:
        conn.close()

    token = _create_jwt({
        "sub": str(user_id),
        "email": email,
        "name": req.name.strip(),
        "exp": int(time.time()) + settings.access_token_expire_minutes * 60,
    })
    return {
        "status": "registered",
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "name": req.name.strip(), "email": email},
    }


@router.post("/login")
async def login(req: LoginRequest):
    """Authenticate an existing farmer account and return a JWT token."""
    email = req.email.strip().lower()
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, email, name, password_hash, salt FROM users WHERE email = ?", (email,)).fetchone()
    finally:
        conn.close()

    if not row or not hmac.compare_digest(_hash_password(req.password, row["salt"]), row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = _create_jwt({
        "sub": str(row["id"]),
        "email": row["email"],
        "name": row["name"],
        "exp": int(time.time()) + settings.access_token_expire_minutes * 60,
    })
    return {
        "status": "authenticated",
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": row["id"], "name": row["name"], "email": row["email"]},
    }


@router.post("/logout")
async def logout():
    """Logout endpoint (client discards JWT)."""
    return {"status": "logged_out", "message": "Logged out successfully."}
