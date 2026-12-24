from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import auth_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["auth"].register(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@auth_bp.post("/login")
def login():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["auth"].login(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@auth_bp.post("/logout")
@auth_required
def logout():
    current_app.config["SERVICES"]["auth"].logout(g.current_token)
    return api_success(None, "Logged out successfully.")


@auth_bp.get("/me")
@auth_required
def me():
    return api_success({"user": g.sanitized_user}, "Authenticated user profile.")
