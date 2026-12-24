from flask import Blueprint, current_app, g, request

from utils.helpers import api_success
from utils.security import auth_required

recommendation_bp = Blueprint("recommendations", __name__, url_prefix="/api/learner")


@recommendation_bp.get("/recommendations")
@auth_required
def get_recommendations():
    max_duration = None
    raw_dur = request.args.get("max_duration")
    if raw_dur:
        try:
            max_duration = float(raw_dur)
        except ValueError:
            max_duration = None

    data = current_app.config["SERVICES"]["recommendation"].get_recommendations(
        user_id=g.current_user["id"],
        difficulty=request.args.get("difficulty"),
        category=request.args.get("category"),
        max_duration=max_duration,
        skill_id=request.args.get("skill_id"),
        search=request.args.get("search"),
    )
    return api_success(data)
