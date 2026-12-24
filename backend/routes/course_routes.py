from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import auth_required, get_authenticated_user

course_bp = Blueprint("courses", __name__, url_prefix="/api")


@course_bp.get("/courses")
def list_courses():
    user, _ = get_authenticated_user()
    max_duration = None
    raw_dur = request.args.get("max_duration")
    if raw_dur:
        try:
            max_duration = float(raw_dur)
        except ValueError:
            max_duration = None

    data = current_app.config["SERVICES"]["course"].list_courses(
        user_id=user["id"] if user else None,
        difficulty=request.args.get("difficulty"),
        category=request.args.get("category"),
        max_duration=max_duration,
        skill_id=request.args.get("skill_id"),
        search=request.args.get("search"),
    )
    return api_success(data)


@course_bp.get("/courses/<course_id>")
def get_course(course_id: str):
    user, _ = get_authenticated_user()
    detail = current_app.config["SERVICES"]["course"].get_course_detail(
        course_id, user_id=user["id"] if user else None
    )
    if not detail:
        return api_error("Course not found.", 404)
    return api_success(detail)


@course_bp.get("/courses/<course_id>/lessons")
def get_course_lessons(course_id: str):
    user, _ = get_authenticated_user()
    detail = current_app.config["SERVICES"]["course"].get_course_detail(
        course_id, user_id=user["id"] if user else None
    )
    if not detail:
        return api_error("Course not found.", 404)
    return api_success({"course_id": course_id, "lessons": detail["lessons"]})


@course_bp.post("/learner/courses/<course_id>/enroll")
@auth_required
def enroll_course(course_id: str):
    ok, data, msg, status = current_app.config["SERVICES"]["course"].enroll(g.current_user["id"], course_id)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@course_bp.get("/learner/enrollments")
@auth_required
def get_enrollments():
    items = current_app.config["SERVICES"]["course"].get_enrollments(g.current_user["id"])
    return api_success({"enrollments": items})


@course_bp.post("/learner/lessons/<lesson_id>/start")
@auth_required
def start_lesson(lesson_id: str):
    ok, data, msg, status = current_app.config["SERVICES"]["course"].start_lesson(g.current_user["id"], lesson_id)
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)


@course_bp.post("/learner/lessons/<lesson_id>/complete")
@auth_required
def complete_lesson(lesson_id: str):
    payload = request.get_json(silent=True) or {}
    ok, data, msg, status = current_app.config["SERVICES"]["course"].complete_lesson(
        g.current_user["id"],
        lesson_id,
        time_spent_minutes=payload.get("time_spent_minutes"),
    )
    if not ok:
        return api_error(msg, status)
    return api_success(data, msg, status)
