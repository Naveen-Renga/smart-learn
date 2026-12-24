from flask import Blueprint, current_app, g, request

from utils.helpers import api_error, api_success, log_activity, slugify, utc_now_iso
from utils.security import auth_required
from utils.validators import validate_proficiency

skill_bp = Blueprint("skills", __name__, url_prefix="/api")


@skill_bp.get("/skills")
def list_all_skills():
    storage = current_app.config["STORAGE"]
    search = (request.args.get("search") or "").strip().lower()
    category = (request.args.get("category") or "").strip().lower()
    skills = storage.read_json("skills")
    if search:
        skills = [s for s in skills if search in s.get("name", "").lower() or search in s.get("category", "").lower()]
    if category and category != "all":
        skills = [s for s in skills if s.get("category", "").lower() == category]
    skills.sort(key=lambda s: s.get("name", "").lower())
    categories = sorted({s.get("category", "") for s in storage.read_json("skills") if s.get("category")})
    return api_success({"skills": skills, "categories": categories})


@skill_bp.get("/learner/skills")
@auth_required
def list_learner_skills():
    items = current_app.config["SERVICES"]["skill_gap"].get_learner_skill_records(g.current_user["id"])
    return api_success({"skills": items})


@skill_bp.post("/learner/skills")
@auth_required
def add_learner_skill():
    storage = current_app.config["STORAGE"]
    gap_service = current_app.config["SERVICES"]["skill_gap"]
    payload = request.get_json(silent=True) or {}

    skill_id = payload.get("skill_id")
    skill_name = payload.get("skill_name")
    proficiency = payload.get("proficiency") or "Beginner"
    if not validate_proficiency(proficiency):
        return api_error("Proficiency must be Beginner, Intermediate, or Advanced.", 400)

    skill = gap_service.resolve_skill(skill_id=skill_id, skill_name=skill_name)
    if not skill and skill_name and len(skill_name.strip()) >= 2:
        # Create custom catalog skill safely using normalized slug
        clean_name = skill_name.strip()
        slug = slugify(clean_name)
        skill = storage.add_record(
            "skills",
            {
                "id": f"skl_{slug.replace('-', '_')}",
                "name": clean_name,
                "slug": slug,
                "category": (payload.get("category") or "General").strip(),
                "description": f"Learner-added skill: {clean_name}.",
                "assessment_id": None,
            },
            id_prefix="skl",
        )
    if not skill:
        return api_error("Please select a valid skill or enter a skill name.", 400)

    existing = storage.find_one(
        "learner_skills",
        lambda ls: ls.get("user_id") == g.current_user["id"] and ls.get("skill_id") == skill["id"],
    )
    now = utc_now_iso()
    if existing:
        updated = storage.update_record(
            "learner_skills",
            existing["id"],
            {"proficiency": proficiency, "self_assessed": True},
        )
        return api_success({"learner_skill": updated, "skill_gap": gap_service.calculate_gap(g.current_user["id"])}, "Skill updated.", 200)

    # Self-declared skills start as 'Assessment Pending' and 'unverified' (never auto-Completed!)
    created = storage.add_record(
        "learner_skills",
        {
            "user_id": g.current_user["id"],
            "skill_id": skill["id"],
            "proficiency": proficiency,
            "self_assessed": True,
            "status": "Assessment Pending",
            "verification_status": "unverified",
            "best_score": None,
            "completed_at": None,
            "updated_at": now,
        },
        id_prefix="lsk",
    )
    log_activity(
        storage,
        g.current_user["id"],
        "skill_added",
        f"Added skill: {skill['name']}",
        f"Self-assessed at {proficiency} level (verification pending).",
        {"skill_id": skill["id"], "proficiency": proficiency},
    )
    gap = gap_service.calculate_gap(g.current_user["id"])
    return api_success({"learner_skill": created, "skill_gap": gap}, "Skill added successfully.", 201)


@skill_bp.put("/learner/skills/<record_id>")
@auth_required
def update_learner_skill(record_id: str):
    storage = current_app.config["STORAGE"]
    ls = storage.get_by_id("learner_skills", record_id)
    if not ls or ls.get("user_id") != g.current_user["id"]:
        return api_error("Skill record not found.", 404)

    payload = request.get_json(silent=True) or {}
    updates = {}
    if "proficiency" in payload:
        if not validate_proficiency(payload["proficiency"]):
            return api_error("Proficiency must be Beginner, Intermediate, or Advanced.", 400)
        updates["proficiency"] = payload["proficiency"]
    # Note: clients cannot spoof verification_status or mark themselves Completed
    if updates:
        ls = storage.update_record("learner_skills", record_id, updates)
    gap = current_app.config["SERVICES"]["skill_gap"].calculate_gap(g.current_user["id"])
    return api_success({"learner_skill": ls, "skill_gap": gap}, "Skill updated.")


@skill_bp.delete("/learner/skills/<record_id>")
@auth_required
def delete_learner_skill(record_id: str):
    storage = current_app.config["STORAGE"]
    ls = storage.get_by_id("learner_skills", record_id)
    if not ls or ls.get("user_id") != g.current_user["id"]:
        return api_error("Skill record not found.", 404)
    storage.delete_record("learner_skills", record_id)
    gap = current_app.config["SERVICES"]["skill_gap"].calculate_gap(g.current_user["id"])
    return api_success({"skill_gap": gap}, "Skill removed.")
