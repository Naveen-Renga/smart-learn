import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Optional

from flask import current_app, g, request
from werkzeug.security import check_password_hash, generate_password_hash

from .helpers import api_error, parse_iso_date, sanitize_user


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    if not password_hash or not password:
        return False
    return check_password_hash(password_hash, password)


def generate_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_session(storage, user_id: str, ttl_hours: int = 168) -> str:
    token = generate_token()
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=ttl_hours)
    storage.add_record(
        "sessions",
        {
            "user_id": user_id,
            "token_hash": hash_token(token),
            "created_at": now.isoformat(),
            "expires_at": expires.isoformat(),
        },
        id_prefix="ses",
    )
    return token


def revoke_token(storage, token: str) -> bool:
    if not token:
        return False
    token_hash = hash_token(token)
    sessions = storage.read_json("sessions")
    remaining = [s for s in sessions if s.get("token_hash") != token_hash]
    if len(remaining) == len(sessions):
        return False
    storage.write_json("sessions", remaining)
    return True


def extract_bearer_token() -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        return token or None
    return None


def get_authenticated_user():
    token = extract_bearer_token()
    if not token:
        return None, None
    storage = current_app.config["STORAGE"]
    token_hash = hash_token(token)
    session = storage.find_one("sessions", lambda s: s.get("token_hash") == token_hash)
    if not session:
        return None, None
    expires_at = parse_iso_date(session.get("expires_at"))
    if expires_at and expires_at < datetime.now(timezone.utc):
        storage.delete_record("sessions", session["id"])
        return None, None
    user = storage.get_by_id("users", session.get("user_id", ""))
    if not user:
        return None, None
    return user, token


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user, token = get_authenticated_user()
        if not user:
            return api_error("Authentication required. Please log in.", 401)
        g.current_user = user
        g.sanitized_user = sanitize_user(user)
        g.current_token = token
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user, token = get_authenticated_user()
        if not user:
            return api_error("Authentication required. Please log in.", 401)
        if user.get("role") != "admin":
            return api_error("Admin privileges are required to access this resource.", 403)
        g.current_user = user
        g.sanitized_user = sanitize_user(user)
        g.current_token = token
        return fn(*args, **kwargs)

    return wrapper
