from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import auth_required

learner_bp = Blueprint("learner", __name__, url_prefix="/api/learner")


@learner_bp.get("/profile")
@auth_required
def get_profile():
    storage = current_app.config["STORAGE"]
    services = current_app.config["SERVICES"]
    user = g.sanitized_user
    target_role = storage.get_by_id("roles", user["target_role_id"]) if user.get("target_role_id") else None
    skills = services["skill_gap"].get_learner_skill_records(user["id"])
    enrollments = services["course"].get_enrollments(user["id"])
    gap = services["skill_gap"].calculate_gap(user["id"])
    return api_success(
        {
            "user": user,
            "target_role": target_role,
            "skills": skills,
            "completed_courses": [e for e in enrollments if e.get("status") == "completed"],
            "overall_progress": gap.get("completion_percentage", 0.0),
            "skill_gap_summary": {
                "total_required": gap.get("total_required", 0),
                "completed_count": gap.get("completed_count", 0),
                "missing_count": gap.get("missing_count", 0),
            },
        }
    )


@learner_bp.put("/profile")
@auth_required
def update_profile():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["auth"].update_profile(g.current_user["id"], payload)
    if not ok:
        return api_error(msg, status)
    gap = current_app.config["SERVICES"]["skill_gap"].calculate_gap(g.current_user["id"])
    return api_success({"user": data, "skill_gap": gap}, msg, status)


@learner_bp.get("/dashboard")
@auth_required
def get_dashboard():
    data = current_app.config["SERVICES"]["progress"].get_dashboard(g.current_user["id"])
    return api_success(data)
