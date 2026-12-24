from flask import Blueprint, current_app

from utils.helpers import api_error, api_success

role_bp = Blueprint("roles", __name__, url_prefix="/api/roles")


@role_bp.get("")
def list_roles():
    storage = current_app.config["STORAGE"]
    roles = storage.read_json("roles")
    skills_map = {s["id"]: s for s in storage.read_json("skills")}
    enriched = []
    for r in roles:
        req_skills = [
            {"id": sid, "name": skills_map[sid]["name"], "slug": skills_map[sid]["slug"], "category": skills_map[sid]["category"]}
            for sid in r.get("required_skill_ids", [])
            if sid in skills_map
        ]
        enriched.append({**r, "required_skills": req_skills, "skill_count": len(req_skills)})
    return api_success({"roles": enriched})


@role_bp.get("/<role_id>")
def get_role(role_id: str):
    storage = current_app.config["STORAGE"]
    role = storage.get_by_id("roles", role_id)
    if not role:
        return api_error("Career role not found.", 404)
    skills_map = {s["id"]: s for s in storage.read_json("skills")}
    req_skills = [skills_map[sid] for sid in role.get("required_skill_ids", []) if sid in skills_map]
    return api_success({**role, "required_skills": req_skills, "skill_count": len(req_skills)})
