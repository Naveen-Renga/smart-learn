from typing import Dict, List, Optional, Tuple

from utils.helpers import log_activity, utc_now_iso


class CourseService:
    def __init__(self, storage):
        self.storage = storage

    def _course_progress_stats(self, user_id: Optional[str], course_id: str, lessons: List[Dict]) -> Dict:
        total = len(lessons)
        if not user_id:
            return {"total_lessons": total, "completed_lessons": 0, "progress_percent": 0.0, "completed_lesson_ids": []}
        progress = [
            lp
            for lp in self.storage.read_json("lesson_progress")
            if lp.get("user_id") == user_id and lp.get("course_id") == course_id
        ]
        completed_ids = [lp["lesson_id"] for lp in progress if lp.get("status") == "completed"]
        completed_count = len({lid for lid in completed_ids if any(l["id"] == lid for l in lessons)})
        pct = round((completed_count / total) * 100, 1) if total > 0 else 0.0
        return {
            "total_lessons": total,
            "completed_lessons": completed_count,
            "progress_percent": pct,
            "completed_lesson_ids": completed_ids,
        }

    def list_courses(
        self,
        user_id: Optional[str] = None,
        difficulty: Optional[str] = None,
        category: Optional[str] = None,
        max_duration: Optional[float] = None,
        skill_id: Optional[str] = None,
        search: Optional[str] = None,
        include_draft: bool = False,
    ) -> Dict:
        courses = self.storage.read_json("courses")
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        lessons_all = self.storage.read_json("lessons")
        lessons_by_course: Dict[str, List[Dict]] = {}
        for l in lessons_all:
            lessons_by_course.setdefault(l.get("course_id"), []).append(l)

        enrollments_map = {}
        if user_id:
            enrollments_map = {
                e["course_id"]: e
                for e in self.storage.read_json("enrollments")
                if e.get("user_id") == user_id
            }

        categories = sorted({c.get("category", "") for c in courses if c.get("category")})
        results = []
        for c in courses:
            if not include_draft and c.get("status", "published") != "published":
                continue
            if difficulty and difficulty.lower() != "all" and c.get("difficulty", "").lower() != difficulty.lower():
                continue
            if category and category.lower() != "all" and c.get("category", "").lower() != category.lower():
                continue
            if skill_id and skill_id.lower() != "all" and c.get("skill_id") != skill_id:
                continue
            if max_duration is not None and float(c.get("duration_hours", 0)) > max_duration:
                continue
            skill = skills_map.get(c.get("skill_id"), {})
            if search:
                q = search.strip().lower()
                hay = f"{c.get('title', '')} {c.get('description', '')} {skill.get('name', '')} {c.get('instructor', '')}".lower()
                if q not in hay:
                    continue

            c_lessons = lessons_by_course.get(c["id"], [])
            enrollment = enrollments_map.get(c["id"])
            stats = self._course_progress_stats(user_id, c["id"], c_lessons)
            results.append(
                {
                    **c,
                    "lesson_count": len(c_lessons),
                    "skill_name": skill.get("name", "General"),
                    "assessment_id": skill.get("assessment_id"),
                    "is_enrolled": enrollment is not None,
                    "enrollment_status": enrollment.get("status") if enrollment else None,
                    "progress_percent": stats["progress_percent"],
                    "completed_lessons": stats["completed_lessons"],
                }
            )

        results.sort(key=lambda x: x.get("title", "").lower())
        return {"courses": results, "categories": categories}

    def get_course_detail(self, course_id: str, user_id: Optional[str] = None) -> Optional[Dict]:
        course = self.storage.get_by_id("courses", course_id)
        if not course:
            return None
        skill = self.storage.get_by_id("skills", course.get("skill_id", ""))
        lessons = sorted(
            self.storage.find("lessons", lambda l: l.get("course_id") == course_id),
            key=lambda l: l.get("order", 0),
        )
        enrollment = None
        if user_id:
            enrollment = self.storage.find_one(
                "enrollments",
                lambda e: e.get("user_id") == user_id and e.get("course_id") == course_id,
            )
        stats = self._course_progress_stats(user_id, course_id, lessons)

        lp_map = {}
        if user_id:
            for lp in self.storage.find(
                "lesson_progress",
                lambda p: p.get("user_id") == user_id and p.get("course_id") == course_id,
            ):
                lp_map[lp["lesson_id"]] = lp

        enriched_lessons = []
        for l in lessons:
            lp = lp_map.get(l["id"])
            enriched_lessons.append(
                {
                    **l,
                    "status": lp.get("status") if lp else "not_started",
                    "started_at": lp.get("started_at") if lp else None,
                    "completed_at": lp.get("completed_at") if lp else None,
                    "time_spent_minutes": lp.get("time_spent_minutes", 0) if lp else 0,
                }
            )

        return {
            **course,
            "lesson_count": len(enriched_lessons),
            "skill": skill,
            "lessons": enriched_lessons,
            "is_enrolled": enrollment is not None,
            "enrollment": enrollment,
            "progress_percent": stats["progress_percent"],
            "completed_lessons": stats["completed_lessons"],
        }

    def enroll(self, user_id: str, course_id: str) -> Tuple[bool, Dict, str, int]:
        course = self.storage.get_by_id("courses", course_id)
        if not course:
            return False, {}, "Course not found.", 404

        existing = self.storage.find_one(
            "enrollments",
            lambda e: e.get("user_id") == user_id and e.get("course_id") == course_id,
        )
        if existing:
            return True, existing, "Already enrolled in this course.", 200

        now = utc_now_iso()
        enrollment = self.storage.add_record(
            "enrollments",
            {
                "user_id": user_id,
                "course_id": course_id,
                "enrolled_at": now,
                "last_accessed_at": now,
                "completed_at": None,
                "status": "in_progress",
            },
            id_prefix="enr",
        )

        # Ensure learner_skills entry reflects Learning (never auto-Completed!)
        skill_id = course.get("skill_id")
        if skill_id:
            ls = self.storage.find_one(
                "learner_skills",
                lambda x: x.get("user_id") == user_id and x.get("skill_id") == skill_id,
            )
            if not ls:
                self.storage.add_record(
                    "learner_skills",
                    {
                        "user_id": user_id,
                        "skill_id": skill_id,
                        "proficiency": "Beginner",
                        "self_assessed": False,
                        "status": "Learning",
                        "verification_status": "unverified",
                        "best_score": None,
                        "completed_at": None,
                        "updated_at": now,
                    },
                    id_prefix="lsk",
                )
            elif ls.get("verification_status") not in {"assessment_passed", "trainer_verified"} and ls.get("status") == "Not Started":
                self.storage.update_record("learner_skills", ls["id"], {"status": "Learning"})

        log_activity(
            self.storage,
            user_id,
            "course_enrolled",
            f"Enrolled in {course['title']}",
            f"Started learning path for {course['title']}.",
            {"course_id": course_id, "skill_id": skill_id},
        )
        return True, enrollment, "Enrolled successfully.", 201

    def get_enrollments(self, user_id: str) -> List[Dict]:
        enrollments = self.storage.find("enrollments", lambda e: e.get("user_id") == user_id)
        courses_map = {c["id"]: c for c in self.storage.read_json("courses")}
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        lessons_by_course: Dict[str, List[Dict]] = {}
        for l in self.storage.read_json("lessons"):
            lessons_by_course.setdefault(l.get("course_id"), []).append(l)

        result = []
        for enr in enrollments:
            course = courses_map.get(enr.get("course_id"))
            if not course:
                continue
            skill = skills_map.get(course.get("skill_id"), {})
            stats = self._course_progress_stats(user_id, course["id"], lessons_by_course.get(course["id"], []))
            result.append(
                {
                    **enr,
                    "course": {
                        **course,
                        "skill_name": skill.get("name", "General"),
                        "assessment_id": skill.get("assessment_id"),
                    },
                    "progress_percent": stats["progress_percent"],
                    "completed_lessons": stats["completed_lessons"],
                    "total_lessons": stats["total_lessons"],
                }
            )
        result.sort(key=lambda x: x.get("last_accessed_at") or x.get("enrolled_at") or "", reverse=True)
        return result

    def start_lesson(self, user_id: str, lesson_id: str) -> Tuple[bool, Dict, str, int]:
        lesson = self.storage.get_by_id("lessons", lesson_id)
        if not lesson:
            return False, {}, "Lesson not found.", 404

        course_id = lesson["course_id"]
        now = utc_now_iso()
        # Ensure enrollment exists
        enrollment = self.storage.find_one(
            "enrollments",
            lambda e: e.get("user_id") == user_id and e.get("course_id") == course_id,
        )
        if not enrollment:
            self.enroll(user_id, course_id)
        else:
            self.storage.update_record("enrollments", enrollment["id"], {"last_accessed_at": now})

        lp = self.storage.find_one(
            "lesson_progress",
            lambda p: p.get("user_id") == user_id and p.get("lesson_id") == lesson_id,
        )
        if not lp:
            lp = self.storage.add_record(
                "lesson_progress",
                {
                    "user_id": user_id,
                    "course_id": course_id,
                    "lesson_id": lesson_id,
                    "started_at": now,
                    "completed_at": None,
                    "time_spent_minutes": 0,
                    "status": "started",
                },
                id_prefix="lpg",
            )
        return True, {**lesson, "progress": lp}, "Lesson opened.", 200

    def complete_lesson(self, user_id: str, lesson_id: str, time_spent_minutes: Optional[int] = None) -> Tuple[bool, Dict, str, int]:
        lesson = self.storage.get_by_id("lessons", lesson_id)
        if not lesson:
            return False, {}, "Lesson not found.", 404

        course_id = lesson["course_id"]
        course = self.storage.get_by_id("courses", course_id)
        now = utc_now_iso()

        enrollment = self.storage.find_one(
            "enrollments",
            lambda e: e.get("user_id") == user_id and e.get("course_id") == course_id,
        )
        if not enrollment:
            _, enrollment, _, _ = self.enroll(user_id, course_id)
        else:
            self.storage.update_record("enrollments", enrollment["id"], {"last_accessed_at": now})

        minutes = 0
        if time_spent_minutes is not None:
            try:
                minutes = max(0, min(600, int(time_spent_minutes)))
            except (TypeError, ValueError):
                minutes = 0

        lp = self.storage.find_one(
            "lesson_progress",
            lambda p: p.get("user_id") == user_id and p.get("lesson_id") == lesson_id,
        )
        already_completed = lp is not None and lp.get("status") == "completed"
        if not lp:
            lp = self.storage.add_record(
                "lesson_progress",
                {
                    "user_id": user_id,
                    "course_id": course_id,
                    "lesson_id": lesson_id,
                    "started_at": now,
                    "completed_at": now,
                    "time_spent_minutes": minutes,
                    "status": "completed",
                },
                id_prefix="lpg",
            )
        else:
            new_minutes = max(lp.get("time_spent_minutes", 0), minutes)
            lp = self.storage.update_record(
                "lesson_progress",
                lp["id"],
                {
                    "status": "completed",
                    "completed_at": lp.get("completed_at") or now,
                    "time_spent_minutes": new_minutes,
                },
            )

        # Recalculate course completion
        course_lessons = self.storage.find("lessons", lambda l: l.get("course_id") == course_id)
        stats = self._course_progress_stats(user_id, course_id, course_lessons)
        course_completed = stats["total_lessons"] > 0 and stats["completed_lessons"] >= stats["total_lessons"]

        if course_completed and enrollment.get("status") != "completed":
            self.storage.update_record(
                "enrollments",
                enrollment["id"],
                {"status": "completed", "completed_at": now, "last_accessed_at": now},
            )
            # Mark skill Assessment Pending (NOT Completed until assessment passes or trainer verifies!)
            if course and course.get("skill_id"):
                ls = self.storage.find_one(
                    "learner_skills",
                    lambda x: x.get("user_id") == user_id and x.get("skill_id") == course["skill_id"],
                )
                if ls and ls.get("verification_status") not in {"assessment_passed", "trainer_verified"}:
                    self.storage.update_record("learner_skills", ls["id"], {"status": "Assessment Pending"})
            log_activity(
                self.storage,
                user_id,
                "course_completed",
                f"Completed {course['title'] if course else 'course'}",
                "Finished all lessons. Take the skill assessment to verify mastery.",
                {"course_id": course_id},
            )
        elif not already_completed:
            log_activity(
                self.storage,
                user_id,
                "lesson_completed",
                f"Completed lesson: {lesson['title']}",
                f"Course: {course['title'] if course else course_id}",
                {"course_id": course_id, "lesson_id": lesson_id, "time_spent_minutes": minutes},
            )

        return (
            True,
            {
                "lesson_progress": lp,
                "course_progress": stats,
                "course_completed": course_completed,
            },
            "Lesson marked as completed.",
            200,
        )
