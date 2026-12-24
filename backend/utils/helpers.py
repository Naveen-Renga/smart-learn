import re
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from flask import jsonify


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def slugify(text: str) -> str:
    if not text:
        return ""
    value = text.strip().lower()
    value = value.replace("c++", "cpp").replace("c#", "csharp").replace(".js", "js")
    value = value.replace("/", " ").replace("&", " and ")
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def make_initials(full_name: str) -> str:
    parts = [p for p in (full_name or "").strip().split() if p]
    if not parts:
        return "SL"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def parse_iso_date(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    try:
        text = value.replace("Z", "+00:00")
        dt = datetime.fromisoformat(text)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


def within_date_range(timestamp: Optional[str], start_date: Optional[str], end_date: Optional[str]) -> bool:
    if not start_date and not end_date:
        return True
    dt = parse_iso_date(timestamp)
    if dt is None:
        return False
    if start_date:
        start = parse_iso_date(start_date if "T" in start_date else f"{start_date}T00:00:00+00:00")
        if start and dt < start:
            return False
    if end_date:
        end = parse_iso_date(end_date if "T" in end_date else f"{end_date}T23:59:59+00:00")
        if end and dt > end:
            return False
    return True


def sanitize_user(user: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not user:
        return None
    excluded = {"password_hash", "password"}
    return {k: v for k, v in user.items() if k not in excluded}


def api_success(data: Any = None, message: str = "OK", status_code: int = 200):
    return jsonify({"success": True, "message": message, "data": data}), status_code


def api_error(error: str, status_code: int = 400, details: Any = None):
    payload: Dict[str, Any] = {"success": False, "error": error}
    if details is not None:
        payload["details"] = details
    return jsonify(payload), status_code


def log_activity(storage, user_id: str, activity_type: str, title: str, description: str, metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    return storage.add_record(
        "activities",
        {
            "user_id": user_id,
            "type": activity_type,
            "title": title,
            "description": description,
            "metadata": metadata or {},
        },
        id_prefix="act",
    )
