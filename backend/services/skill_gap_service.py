from typing import Dict, List, Optional

from utils.helpers import slugify


VERIFIED_STATUSES = {"assessment_passed", "trainer_verified"}


class SkillGapService:
    """Calculates real, verified skill gaps for a learner against their target career role."""

    def __init__(self, storage, passing_score: int = 70):
        self.storage = storage
        self.passing_score = passing_score

    def resolve_skill(self, skill_id: Optional[str] = None, skill_name: Optional[str] = None) -> Optional[Dict]:
        skills = self.storage.read_json("skills")
        if skill_id:
            for s in skills:
                if s.get("id") == skill_id:
                    return s
        if skill_name:
            target_slug = slugify(skill_name)
            for s in skills:
                if s.get("slug") == target_slug or slugify(s.get("name", "")) == target_slug:
                    return s
        return None

    def get_learner_skill_records(self, user_id: str) -> List[Dict]:
        records = self.storage.find("learner_skills", lambda ls: ls.get("user_id") == user_id)
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        courses_by_skill = {}
        for c in self.storage.read_json("courses"):
            courses_by_skill.setdefault(c.get("skill_id"), []).append(c)

        enriched = []
        for rec in records:
            skill = skills_map.get(rec.get("skill_id"))
            if not skill:
                continue
            item = dict(rec)
            item["skill_name"] = skill["name"]
            item["skill_slug"] = skill["slug"]
            item["category"] = skill["category"]
            item["assessment_id"] = skill.get("assessment_id")
            item["related_course_id"] = courses_by_skill.get(skill["id"], [{}])[0].get("id")
            item["is_completed_verified"] = rec.get("verification_status") in VERIFIED_STATUSES
            enriched.append(item)
        enriched.sort(key=lambda x: x["skill_name"].lower())
        return enriched

    def calculate_gap(self, user_id: str) -> Dict:
        user = self.storage.get_by_id("users", user_id)
        if not user:
            return {"has_target_role": False, "error": "User not found"}

        role_id = user.get("target_role_id")
        role = self.storage.get_by_id("roles", role_id) if role_id else None
        if not role:
            return {
                "has_target_role": False,
                "target_role": None,
                "total_required": 0,
                "completed_count": 0,
                "matched_count": 0,
                "missing_count": 0,
                "in_progress_count": 0,
                "needs_improvement_count": 0,
                "completion_percentage": 0.0,
                "required_skills": [],
                "matched_skills": [],
                "missing_skills": [],
                "undeclared_skills": [],
                "completed_skills": [],
                "skills_requiring_improvement": [],
                "passing_score": self.passing_score,
            }

        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        learner_skills_map = {
            ls["skill_id"]: ls
            for ls in self.storage.read_json("learner_skills")
            if ls.get("user_id") == user_id
        }
        enrollments = [
            e for e in self.storage.read_json("enrollments") if e.get("user_id") == user_id
        ]
        enrolled_course_ids = {e["course_id"] for e in enrollments}
        courses_by_skill: Dict[str, List[Dict]] = {}
        for c in self.storage.read_json("courses"):
            if c.get("status", "published") == "published":
                courses_by_skill.setdefault(c.get("skill_id"), []).append(c)

        attempts_by_skill: Dict[str, List[Dict]] = {}
        for a in self.storage.read_json("assessment_attempts"):
            if a.get("user_id") == user_id:
                attempts_by_skill.setdefault(a.get("skill_id"), []).append(a)

        lessons_by_course: Dict[str, List[Dict]] = {}
        for l in self.storage.read_json("lessons"):
            lessons_by_course.setdefault(l.get("course_id"), []).append(l)

        completed_lesson_ids = {
            lp["lesson_id"]
            for lp in self.storage.read_json("lesson_progress")
            if lp.get("user_id") == user_id and lp.get("status") == "completed"
        }

        required_details: List[Dict] = []
        matched_skills: List[Dict] = []
        missing_skills: List[Dict] = []
        undeclared_skills: List[Dict] = []
        completed_skills: List[Dict] = []
        needs_improvement_skills: List[Dict] = []
        in_progress_skills: List[Dict] = []

        for req_skill_id in role.get("required_skill_ids", []):
            skill = skills_map.get(req_skill_id)
            if not skill:
                continue

            ls = learner_skills_map.get(req_skill_id)
            skill_courses = courses_by_skill.get(req_skill_id, [])
            primary_course = skill_courses[0] if skill_courses else None
            skill_attempts = sorted(
                attempts_by_skill.get(req_skill_id, []),
                key=lambda x: x.get("submitted_at", ""),
                reverse=True,
            )
            best_score = max((a.get("score", 0) for a in skill_attempts), default=ls.get("best_score") if ls else None)

            enrolled_for_skill = any(c["id"] in enrolled_course_ids for c in skill_courses)
            all_lessons_done = False
            if primary_course:
                c_lessons = lessons_by_course.get(primary_course["id"], [])
                if c_lessons and all(l["id"] in completed_lesson_ids for l in c_lessons):
                    all_lessons_done = True

            verification_status = ls.get("verification_status", "unverified") if ls else "unverified"
            is_verified_complete = verification_status in VERIFIED_STATUSES

            # Strict status determination: self-declaration NEVER marks a skill Completed
            if is_verified_complete:
                status = "Completed"
            elif skill_attempts and not any(a.get("passed") for a in skill_attempts):
                status = "Needs Improvement"
            elif ls and ls.get("status") == "Needs Improvement":
                status = "Needs Improvement"
            elif all_lessons_done or (ls and ls.get("self_assessed")):
                status = "Assessment Pending"
            elif enrolled_for_skill or (ls and ls.get("status") == "Learning"):
                status = "Learning"
            else:
                status = "Not Started"

            detail = {
                "skill_id": skill["id"],
                "name": skill["name"],
                "slug": skill["slug"],
                "category": skill["category"],
                "description": skill.get("description", ""),
                "assessment_id": skill.get("assessment_id"),
                "course_id": primary_course["id"] if primary_course else None,
                "course_title": primary_course["title"] if primary_course else None,
                "has_learner_record": ls is not None,
                "learner_skill_id": ls["id"] if ls else None,
                "proficiency": ls.get("proficiency") if ls else None,
                "self_assessed": bool(ls.get("self_assessed")) if ls else False,
                "verification_status": verification_status,
                "status": status,
                "is_completed_verified": is_verified_complete,
                "best_score": best_score,
                "attempts_count": len(skill_attempts),
                "completed_at": ls.get("completed_at") if ls else None,
                "enrolled_in_course": enrolled_for_skill,
            }
            required_details.append(detail)

            if ls is not None:
                matched_skills.append(detail)
            else:
                undeclared_skills.append(detail)

            if is_verified_complete:
                completed_skills.append(detail)
            else:
                missing_skills.append(detail)
                if status == "Needs Improvement":
                    needs_improvement_skills.append(detail)
                elif status in {"Learning", "Assessment Pending"}:
                    in_progress_skills.append(detail)

        total_required = len(required_details)
        completed_count = len(completed_skills)
        pct = round((completed_count / total_required) * 100, 1) if total_required > 0 else 0.0

        return {
            "has_target_role": True,
            "target_role": {
                "id": role["id"],
                "name": role["name"],
                "category": role["category"],
                "description": role["description"],
                "avg_salary_range": role.get("avg_salary_range"),
            },
            "passing_score": self.passing_score,
            "total_required": total_required,
            "completed_count": completed_count,
            "matched_count": len(matched_skills),
            "missing_count": len(missing_skills),
            "undeclared_count": len(undeclared_skills),
            "in_progress_count": len(in_progress_skills),
            "needs_improvement_count": len(needs_improvement_skills),
            "completion_percentage": pct,
            "required_skills": required_details,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "undeclared_skills": undeclared_skills,
            "completed_skills": completed_skills,
            "skills_requiring_improvement": needs_improvement_skills,
        }
