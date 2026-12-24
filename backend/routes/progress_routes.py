from flask import Blueprint, current_app, g

from utils.helpers import api_success
from utils.security import auth_required

progress_bp = Blueprint("progress", __name__, url_prefix="/api/learner")


@progress_bp.get("/skill-gap")
@auth_required
def get_skill_gap():
    data = current_app.config["SERVICES"]["skill_gap"].calculate_gap(g.current_user["id"])
    return api_success(data)


@progress_bp.get("/progress")
@auth_required
def get_progress():
    data = current_app.config["SERVICES"]["progress"].get_progress_summary(g.current_user["id"])
    return api_success(data)
