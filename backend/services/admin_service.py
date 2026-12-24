from typing import Dict, List, Optional, Tuple

from utils.helpers import log_activity, sanitize_user, slugify, utc_now_iso
from utils.validators import validate_difficulty, validate_non_empty_string


class AdminService:
    def __init__(self, storage, skill_gap_service):
        self.storage = storage
        self.skill_gap_service = skill_gap_service

    def get_dashboard_analytics(self) -> Dict:
        users = self.storage.read_json("users")
        learners = [u for u in users if u.get("role") == "learner"]
        roles = self.storage.read_json("roles")
        skills = self.storage.read_json("skills")
        courses = self.storage.read_json("courses")
        enrollments = self.storage.read_json("enrollments")
        attempts = self.storage.read_json("assessment_attempts")
        verifications = self.storage.read_json("skill_verifications")
        learner_skills = self.storage.read_json("learner_skills")

        role_counts: Dict[str, int] = {}
        progress_sum = 0.0
        for l in learners:
            rid = l.get("target_role_id")
            if rid:
                role_counts[rid] = role_counts.get(rid, 0) + 1
            gap = self.skill_gap_service.calculate_gap(l["id"])
            progress_sum += gap.get("completion_percentage", 0.0)

        avg_progress = round(progress_sum / len(learners), 1) if learners else 0.0
        avg_score = round(sum(float(a.get("score", 0)) for a in attempts) / len(attempts), 1) if attempts else 0.0
        pass_rate = round((sum(1 for a in attempts if a.get("passed")) / len(attempts)) * 100, 1) if attempts else 0.0

        roles_map = {r["id"]: r["name"] for r in roles}
        role_distribution = [
            {"name": roles_map.get(rid, rid), "learners": count}
            for rid, count in sorted(role_counts.items(), key=lambda x: -x[1])
        ]

        pending_verifications = sum(
            1 for ls in learner_skills if ls.get("verification_status") not in {"assessment_passed", "trainer_verified"} and ls.get("self_assessed")
        )

        recent_learners = sorted(learners, key=lambda x: x.get("created_at", ""), reverse=True)[:5]

        return {
            "total_learners": len(learners),
            "total_roles": len(roles),
            "total_skills": len(skills),
            "total_courses": len(courses),
            "total_enrollments": len(enrollments),
            "total_assessment_attempts": len(attempts),
            "total_verifications": len(verifications),
            "pending_verifications": pending_verifications,
            "average_learner_progress": avg_progress,
            "average_assessment_score": avg_score,
            "assessment_pass_rate": pass_rate,
            "role_distribution": role_distribution,
            "recent_learners": [sanitize_user(l) for l in recent_learners],
        }

    def list_learners(self, search: Optional[str] = None) -> List[Dict]:
        learners = self.storage.find("users", lambda u: u.get("role") == "learner")
        roles_map = {r["id"]: r["name"] for r in self.storage.read_json("roles")}
        enrollments = self.storage.read_json("enrollments")
        result = []
        for l in learners:
            if search:
                q = search.strip().lower()
                if q not in l.get("full_name", "").lower() and q not in l.get("email", "").lower():
                    continue
            gap = self.skill_gap_service.calculate_gap(l["id"])
            enr_count = sum(1 for e in enrollments if e.get("user_id") == l["id"])
            safe = sanitize_user(l)
            safe["target_role_name"] = roles_map.get(l.get("target_role_id")) if l.get("target_role_id") else "Not Selected"
            safe["completion_percentage"] = gap.get("completion_percentage", 0.0)
            safe["completed_skills"] = gap.get("completed_count", 0)
            safe["missing_skills"] = gap.get("missing_count", 0)
            safe["enrollments_count"] = enr_count
            result.append(safe)
        result.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return result

    def get_learner_detail(self, learner_id: str) -> Optional[Dict]:
        user = self.storage.get_by_id("users", learner_id)
        if not user or user.get("role") != "learner":
            return None
        gap = self.skill_gap_service.calculate_gap(learner_id)
        skills = self.skill_gap_service.get_learner_skill_records(learner_id)
        enrollments = self.storage.find("enrollments", lambda e: e.get("user_id") == learner_id)
        attempts = sorted(
            self.storage.find("assessment_attempts", lambda a: a.get("user_id") == learner_id),
            key=lambda x: x.get("submitted_at", ""),
            reverse=True,
        )
        courses_map = {c["id"]: c["title"] for c in self.storage.read_json("courses")}
        skills_map = {s["id"]: s["name"] for s in self.storage.read_json("skills")}
        return {
            "learner": sanitize_user(user),
            "skill_gap": gap,
            "skills": skills,
            "enrollments": [
                {**e, "course_title": courses_map.get(e["course_id"], "Course")} for e in enrollments
            ],
            "attempts": [
                {**a, "skill_name": skills_map.get(a.get("skill_id"), "Skill")} for a in attempts
            ],
        }

    def verify_learner_skill(self, admin_id: str, learner_skill_id: str, decision: str = "approved", note: str = "") -> Tuple[bool, Dict, str, int]:
        ls = self.storage.get_by_id("learner_skills", learner_skill_id)
        if not ls:
            return False, {}, "Learner skill record not found.", 404
        if decision not in {"approved", "rejected"}:
            return False, {}, "Decision must be 'approved' or 'rejected'.", 400

        now = utc_now_iso()
        if decision == "approved":
            updated = self.storage.update_record(
                "learner_skills",
                learner_skill_id,
                {
                    "status": "Completed",
                    "verification_status": "trainer_verified",
                    "completed_at": ls.get("completed_at") or now,
                },
            )
        else:
            updated = self.storage.update_record(
                "learner_skills",
                learner_skill_id,
                {
                    "status": "Needs Improvement",
                    "verification_status": "unverified",
                    "completed_at": None,
                },
            )

        verification = self.storage.add_record(
            "skill_verifications",
            {
                "learner_skill_id": learner_skill_id,
                "user_id": ls["user_id"],
                "skill_id": ls["skill_id"],
                "verified_by": admin_id,
                "decision": decision,
                "note": (note or "").strip(),
                "verified_at": now,
            },
            id_prefix="ver",
        )
        skill = self.storage.get_by_id("skills", ls["skill_id"])
        log_activity(
            self.storage,
            ls["user_id"],
            "skill_verified" if decision == "approved" else "skill_verification_rejected",
            f"Trainer {'verified' if decision == 'approved' else 'requested review on'} {skill['name'] if skill else 'Skill'}",
            note or f"Decision recorded by trainer.",
            {"verification_id": verification["id"], "skill_id": ls["skill_id"]},
        )
        gap = self.skill_gap_service.calculate_gap(ls["user_id"])
        return True, {"learner_skill": updated, "verification": verification, "skill_gap": gap}, f"Skill {decision}.", 200

    # --- Role CRUD ---
    def create_role(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        name = (payload.get("name") or "").strip()
        ok, msg = validate_non_empty_string(name, "Role name", 2, 100)
        if not ok:
            return False, {}, msg, 400
        slug = slugify(name)
        if self.storage.find_one("roles", lambda r: r.get("slug") == slug):
            return False, {}, "A career role with this name already exists.", 409

        skill_ids = payload.get("required_skill_ids") or []
        valid_skill_ids = [sid for sid in skill_ids if self.storage.get_by_id("skills", sid)]
        now = utc_now_iso()
        role = self.storage.add_record(
            "roles",
            {
                "name": name,
                "slug": slug,
                "category": (payload.get("category") or "Technology").strip(),
                "description": (payload.get("description") or "").strip(),
                "avg_salary_range": (payload.get("avg_salary_range") or "").strip(),
                "required_skill_ids": list(dict.fromkeys(valid_skill_ids)),
                "created_at": now,
                "updated_at": now,
            },
            id_prefix="rol",
        )
        return True, role, "Career role created.", 201

    def update_role(self, role_id: str, payload: Dict) -> Tuple[bool, Dict, str, int]:
        role = self.storage.get_by_id("roles", role_id)
        if not role:
            return False, {}, "Career role not found.", 404
        updates = {}
        if "name" in payload:
            name = (payload.get("name") or "").strip()
            ok, msg = validate_non_empty_string(name, "Role name", 2, 100)
            if not ok:
                return False, {}, msg, 400
            updates["name"] = name
            updates["slug"] = slugify(name)
        for field in ("category", "description", "avg_salary_range"):
            if field in payload:
                updates[field] = (payload.get(field) or "").strip()
        if "required_skill_ids" in payload:
            skill_ids = payload.get("required_skill_ids") or []
            updates["required_skill_ids"] = list(
                dict.fromkeys(sid for sid in skill_ids if self.storage.get_by_id("skills", sid))
            )
        updated = self.storage.update_record("roles", role_id, updates)
        return True, updated, "Career role updated.", 200

    def delete_role(self, role_id: str) -> Tuple[bool, str, int]:
        if not self.storage.delete_record("roles", role_id):
            return False, "Career role not found.", 404
        # Clear target_role_id for affected learners
        for u in self.storage.find("users", lambda x: x.get("target_role_id") == role_id):
            self.storage.update_record("users", u["id"], {"target_role_id": None})
        return True, "Career role deleted.", 200

    # --- Skill CRUD ---
    def create_skill(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        name = (payload.get("name") or "").strip()
        ok, msg = validate_non_empty_string(name, "Skill name", 2, 100)
        if not ok:
            return False, {}, msg, 400
        slug = slugify(name)
        if self.storage.find_one("skills", lambda s: s.get("slug") == slug):
            return False, {}, "A skill with this name already exists.", 409
        skill_id = f"skl_{slug.replace('-', '_')}"
        asm_id = f"asm_{slug.replace('-', '_')}"
        skill = self.storage.add_record(
            "skills",
            {
                "id": skill_id,
                "name": name,
                "slug": slug,
                "category": (payload.get("category") or "General").strip(),
                "description": (payload.get("description") or "").strip(),
                "assessment_id": asm_id,
            },
            id_prefix="skl",
        )
        return True, skill, "Skill created.", 201

    def delete_skill(self, skill_id: str) -> Tuple[bool, str, int]:
        if not self.storage.delete_record("skills", skill_id):
            return False, "Skill not found.", 404
        for role in self.storage.read_json("roles"):
            if skill_id in role.get("required_skill_ids", []):
                remaining = [sid for sid in role["required_skill_ids"] if sid != skill_id]
                self.storage.update_record("roles", role["id"], {"required_skill_ids": remaining})
        return True, "Skill deleted.", 200

    # --- Course & Lesson CRUD ---
    def create_course(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        title = (payload.get("title") or "").strip()
        ok, msg = validate_non_empty_string(title, "Course title", 3, 150)
        if not ok:
            return False, {}, msg, 400
        skill_id = payload.get("skill_id")
        if not skill_id or not self.storage.get_by_id("skills", skill_id):
            return False, {}, "A valid related skill_id is required.", 400
        difficulty = payload.get("difficulty") or "Beginner"
        if not validate_difficulty(difficulty):
            return False, {}, "Difficulty must be Beginner, Intermediate, or Advanced.", 400
        try:
            duration = max(1, float(payload.get("duration_hours", 4)))
        except (TypeError, ValueError):
            duration = 4

        objectives = payload.get("objectives") or []
        if isinstance(objectives, str):
            objectives = [line.strip() for line in objectives.splitlines() if line.strip()]

        course = self.storage.add_record(
            "courses",
            {
                "title": title,
                "description": (payload.get("description") or "").strip(),
                "skill_id": skill_id,
                "role_ids": payload.get("role_ids") or [],
                "category": (payload.get("category") or "General").strip(),
                "difficulty": difficulty,
                "duration_hours": duration,
                "instructor": (payload.get("instructor") or "SmartLearn Trainer").strip(),
                "lesson_count": 0,
                "objectives": objectives,
                "thumbnail_color": payload.get("thumbnail_color") or "indigo",
                "status": payload.get("status") if payload.get("status") in {"published", "draft"} else "published",
            },
            id_prefix="crs",
        )
        return True, course, "Course created.", 201

    def update_course(self, course_id: str, payload: Dict) -> Tuple[bool, Dict, str, int]:
        course = self.storage.get_by_id("courses", course_id)
        if not course:
            return False, {}, "Course not found.", 404
        updates = {}
        if "title" in payload:
            ok, msg = validate_non_empty_string(payload.get("title") or "", "Course title", 3, 150)
            if not ok:
                return False, {}, msg, 400
            updates["title"] = payload["title"].strip()
        for f in ("description", "category", "instructor", "thumbnail_color"):
            if f in payload:
                updates[f] = (payload.get(f) or "").strip()
        if "difficulty" in payload:
            if not validate_difficulty(payload["difficulty"]):
                return False, {}, "Invalid difficulty value.", 400
            updates["difficulty"] = payload["difficulty"]
        if "duration_hours" in payload:
            try:
                updates["duration_hours"] = max(1, float(payload["duration_hours"]))
            except (TypeError, ValueError):
                return False, {}, "Duration must be a valid number.", 400
        if "skill_id" in payload:
            if not self.storage.get_by_id("skills", payload["skill_id"]):
                return False, {}, "Skill does not exist.", 400
            updates["skill_id"] = payload["skill_id"]
        if "status" in payload and payload["status"] in {"published", "draft"}:
            updates["status"] = payload["status"]
        if "objectives" in payload:
            objs = payload["objectives"]
            if isinstance(objs, str):
                objs = [line.strip() for line in objs.splitlines() if line.strip()]
            updates["objectives"] = objs
        if "role_ids" in payload:
            updates["role_ids"] = payload["role_ids"]

        updated = self.storage.update_record("courses", course_id, updates)
        return True, updated, "Course updated.", 200

    def delete_course(self, course_id: str) -> Tuple[bool, str, int]:
        if not self.storage.delete_record("courses", course_id):
            return False, "Course not found.", 404
        # Cascade delete lessons linked to this course
        lessons = [l for l in self.storage.read_json("lessons") if l.get("course_id") != course_id]
        self.storage.write_json("lessons", lessons)
        return True, "Course deleted.", 200

    def add_lesson(self, course_id: str, payload: Dict) -> Tuple[bool, Dict, str, int]:
        course = self.storage.get_by_id("courses", course_id)
        if not course:
            return False, {}, "Course not found.", 404
        title = (payload.get("title") or "").strip()
        ok, msg = validate_non_empty_string(title, "Lesson title", 2, 160)
        if not ok:
            return False, {}, msg, 400
        existing = self.storage.find("lessons", lambda l: l.get("course_id") == course_id)
        concepts = payload.get("key_concepts") or []
        if isinstance(concepts, str):
            concepts = [x.strip() for x in concepts.splitlines() if x.strip()]
        lesson = self.storage.add_record(
            "lessons",
            {
                "course_id": course_id,
                "order": int(payload.get("order") or (len(existing) + 1)),
                "title": title,
                "duration_minutes": int(payload.get("duration_minutes") or 20),
                "content": (payload.get("content") or "").strip(),
                "code_example": payload.get("code_example") or "",
                "key_concepts": concepts,
                "practice_task": (payload.get("practice_task") or "").strip(),
                "resources": payload.get("resources") or [],
            },
            id_prefix="lsn",
        )
        self.storage.update_record("courses", course_id, {"lesson_count": len(existing) + 1})
        return True, lesson, "Lesson added.", 201

    # --- Assessment & Question CRUD ---
    def list_assessments_admin(self) -> List[Dict]:
        assessments = self.storage.read_json("assessments")
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        return [
            {
                **a,
                "skill_name": skills_map.get(a.get("skill_id"), {}).get("name", "Skill"),
                "question_count": len(a.get("questions", [])),
            }
            for a in assessments
        ]

    def upsert_assessment(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        skill_id = payload.get("skill_id")
        skill = self.storage.get_by_id("skills", skill_id or "")
        if not skill:
            return False, {}, "A valid skill_id is required.", 400
        title = (payload.get("title") or f"{skill['name']} Skill Verification Assessment").strip()
        passing_score = max(1, min(100, int(payload.get("passing_score") or 70)))
        existing = self.storage.find_one("assessments", lambda a: a.get("skill_id") == skill_id)
        if existing:
            updated = self.storage.update_record(
                "assessments",
                existing["id"],
                {
                    "title": title,
                    "description": (payload.get("description") or existing.get("description", "")).strip(),
                    "passing_score": passing_score,
                },
            )
            return True, updated, "Assessment updated.", 200
        created = self.storage.add_record(
            "assessments",
            {
                "id": skill.get("assessment_id") or f"asm_{skill['slug'].replace('-', '_')}",
                "skill_id": skill_id,
                "title": title,
                "description": (payload.get("description") or "").strip(),
                "passing_score": passing_score,
                "questions": [],
            },
            id_prefix="asm",
        )
        return True, created, "Assessment created.", 201

    def add_question(self, assessment_id: str, payload: Dict) -> Tuple[bool, Dict, str, int]:
        asm = self.storage.get_by_id("assessments", assessment_id)
        if not asm:
            return False, {}, "Assessment not found.", 404
        prompt = (payload.get("prompt") or "").strip()
        ok, msg = validate_non_empty_string(prompt, "Question prompt", 5, 500)
        if not ok:
            return False, {}, msg, 400
        options = [str(o).strip() for o in (payload.get("options") or []) if str(o).strip()]
        if len(options) < 2:
            return False, {}, "At least 2 answer options are required.", 400
        try:
            correct_index = int(payload.get("correct_index"))
        except (TypeError, ValueError):
            return False, {}, "Valid correct_index is required.", 400
        if not (0 <= correct_index < len(options)):
            return False, {}, "correct_index is out of bounds.", 400

        questions = list(asm.get("questions", []))
        new_q = {
            "id": f"q_{assessment_id}_{len(questions) + 1}_{slugify(prompt[:16]) or 'item'}",
            "prompt": prompt,
            "options": options,
            "correct_index": correct_index,
            "explanation": (payload.get("explanation") or "").strip(),
        }
        questions.append(new_q)
        updated = self.storage.update_record("assessments", assessment_id, {"questions": questions})
        return True, updated, "Question added.", 201

    def delete_question(self, assessment_id: str, question_id: str) -> Tuple[bool, str, int]:
        asm = self.storage.get_by_id("assessments", assessment_id)
        if not asm:
            return False, "Assessment not found.", 404
        remaining = [q for q in asm.get("questions", []) if q.get("id") != question_id]
        if len(remaining) == len(asm.get("questions", [])):
            return False, "Question not found.", 404
        self.storage.update_record("assessments", assessment_id, {"questions": remaining})
        return True, "Question deleted.", 200
