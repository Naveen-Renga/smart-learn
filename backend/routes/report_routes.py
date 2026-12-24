from flask import Blueprint, Response, current_app, g, request

from utils.helpers import api_error, api_success
from utils.security import auth_required

report_bp = Blueprint("reports", __name__, url_prefix="/api/reports")


def _resolve_target_user_id() -> str:
    requested = request.args.get("learner_id")
    if requested and g.current_user.get("role") == "admin":
        return requested
    return g.current_user["id"]


def _maybe_pdf_response(report_type: str, target_user_id: str):
    if request.args.get("format", "").lower() == "pdf":
        start_date = request.args.get("start_date") or None
        end_date = request.args.get("end_date") or None
        pdf_bytes = current_app.config["SERVICES"]["report"].export_pdf(
            report_type, target_user_id, start_date=start_date, end_date=end_date
        )
        return Response(
            pdf_bytes,
            mimetype="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="smartlearn-{report_type}.pdf"'},
        )
    return None


@report_bp.get("/skill-gap")
@auth_required
def skill_gap_report():
    target_id = _resolve_target_user_id()
    if not current_app.config["STORAGE"].get_by_id("users", target_id):
        return api_error("Learner not found.", 404)
    pdf_resp = _maybe_pdf_response("skill-gap", target_id)
    if pdf_resp:
        return pdf_resp
    return api_success(current_app.config["SERVICES"]["report"].skill_gap_report(target_id))


@report_bp.get("/completed-skills")
@auth_required
def completed_skills_report():
    target_id = _resolve_target_user_id()
    if not current_app.config["STORAGE"].get_by_id("users", target_id):
        return api_error("Learner not found.", 404)
    pdf_resp = _maybe_pdf_response("completed-skills", target_id)
    if pdf_resp:
        return pdf_resp
    data = current_app.config["SERVICES"]["report"].completed_skills_report(
        target_id,
        start_date=request.args.get("start_date") or None,
        end_date=request.args.get("end_date") or None,
    )
    return api_success(data)


@report_bp.get("/activity")
@auth_required
def activity_report():
    target_id = _resolve_target_user_id()
    if not current_app.config["STORAGE"].get_by_id("users", target_id):
        return api_error("Learner not found.", 404)
    pdf_resp = _maybe_pdf_response("activity", target_id)
    if pdf_resp:
        return pdf_resp
    data = current_app.config["SERVICES"]["report"].activity_report(
        target_id,
        start_date=request.args.get("start_date") or None,
        end_date=request.args.get("end_date") or None,
    )
    return api_success(data)


@report_bp.get("/overall-progress")
@auth_required
def overall_progress_report():
    target_id = _resolve_target_user_id()
    if not current_app.config["STORAGE"].get_by_id("users", target_id):
        return api_error("Learner not found.", 404)
    pdf_resp = _maybe_pdf_response("overall-progress", target_id)
    if pdf_resp:
        return pdf_resp
    data = current_app.config["SERVICES"]["report"].overall_progress_report(
        target_id,
        start_date=request.args.get("start_date") or None,
        end_date=request.args.get("end_date") or None,
    )
    return api_success(data)
