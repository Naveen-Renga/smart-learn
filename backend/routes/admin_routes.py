from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import admin_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/dashboard")
@admin_required
def dashboard():
    data = current_app.config["SERVICES"]["admin"].get_dashboard_analytics()
    return api_success(data)


@admin_bp.get("/learners")
@admin_required
def list_learners():
    search = request.args.get("search")
    items = current_app.config["SERVICES"]["admin"].list_learners(search=search)
    return api_success({"learners": items})


@admin_bp.get("/learners/<learner_id>")
@admin_required
def get_learner(learner_id: str):
    data = current_app.config["SERVICES"]["admin"].get_learner_detail(learner_id)
    if not data:
        return api_error("Learner not found.", 404)
    return api_success(data)


@admin_bp.post("/skills/<learner_skill_id>/verify")
@admin_required
def verify_skill(learner_skill_id: str):
    payload = request.get_json(silent=True) or {}
    decision = payload.get("decision", "approved")
    note = payload.get("note", "")
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].verify_learner_skill(
        g.current_user["id"], learner_skill_id, decision=decision, note=note
    )
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


# Roles CRUD
@admin_bp.post("/roles")
@admin_required
def create_role():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].create_role(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.put("/roles/<role_id>")
@admin_required
def update_role(role_id: str):
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].update_role(role_id, payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.delete("/roles/<role_id>")
@admin_required
def delete_role(role_id: str):
    ok, msg, status = current_app.config["SERVICES"]["admin"].delete_role(role_id)
    if not ok:
        return api_error(msg, status)
    return api_success(None, msg, status)


# Skills CRUD
@admin_bp.post("/skills")
@admin_required
def create_skill():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].create_skill(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.delete("/skills/<skill_id>")
@admin_required
def delete_skill(skill_id: str):
    ok, msg, status = current_app.config["SERVICES"]["admin"].delete_skill(skill_id)
    if not ok:
        return api_error(msg, status)
    return api_success(None, msg, status)


# Courses & Lessons CRUD
@admin_bp.post("/courses")
@admin_required
def create_course():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].create_course(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.put("/courses/<course_id>")
@admin_required
def update_course(course_id: str):
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].update_course(course_id, payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.delete("/courses/<course_id>")
@admin_required
def delete_course(course_id: str):
    ok, msg, status = current_app.config["SERVICES"]["admin"].delete_course(course_id)
    if not ok:
        return api_error(msg, status)
    return api_success(None, msg, status)


@admin_bp.post("/courses/<course_id>/lessons")
@admin_required
def add_lesson(course_id: str):
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].add_lesson(course_id, payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


# Assessments & Questions CRUD
@admin_bp.get("/assessments")
@admin_required
def list_assessments():
    items = current_app.config["SERVICES"]["admin"].list_assessments_admin()
    return api_success({"assessments": items})


@admin_bp.post("/assessments")
@admin_required
def upsert_assessment():
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].upsert_assessment(payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.post("/assessments/<assessment_id>/questions")
@admin_required
def add_question(assessment_id: str):
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["admin"].add_question(assessment_id, payload)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@admin_bp.delete("/assessments/<assessment_id>/questions/<question_id>")
@admin_required
def delete_question(assessment_id: str, question_id: str):
    ok, msg, status = current_app.config["SERVICES"]["admin"].delete_question(assessment_id, question_id)
    if not ok:
        return api_error(msg, status)
    return api_success(None, msg, status)
