from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import auth_required

assessment_bp = Blueprint("assessments", __name__, url_prefix="/api")


@assessment_bp.get("/assessments")
@auth_required
def list_assessments():
    items = current_app.config["SERVICES"]["assessment"].list_assessments(g.current_user["id"])
    return api_success({"assessments": items})


@assessment_bp.get("/assessments/<assessment_id>")
@auth_required
def get_assessment(assessment_id: str):
    data = current_app.config["SERVICES"]["assessment"].get_assessment_for_learner(assessment_id)
    if not data:
        return api_error("Assessment not found.", 404)
    return api_success(data)


@assessment_bp.post("/assessments/<assessment_id>/submit")
@auth_required
def submit_assessment(assessment_id: str):
    payload = request.get_json(silent=True) or {}
    answers = payload.get("answers", {})
    ok, data, msg, status = current_app.config["SERVICES"]["assessment"].submit_assessment(
        g.current_user["id"], assessment_id, answers
    )
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@assessment_bp.get("/learner/assessment-history")
@auth_required
def get_history():
    items = current_app.config["SERVICES"]["assessment"].get_history(g.current_user["id"])
    return api_success({"attempts": items})
