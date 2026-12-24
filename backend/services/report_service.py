from datetime import datetime, timezone
from typing import Dict, Optional

from utils.helpers import sanitize_user, within_date_range
from utils.pdf_generator import generate_report_pdf


class ReportService:
    """Generates all 4 real-data reports and pure-Python downloadable PDFs."""

    def __init__(self, storage, skill_gap_service, course_service, progress_service):
        self.storage = storage
        self.skill_gap_service = skill_gap_service
        self.course_service = course_service
        self.progress_service = progress_service

    def _generated_stamp(self) -> str:
        return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    def skill_gap_report(self, user_id: str) -> Dict:
        user = sanitize_user(self.storage.get_by_id("users", user_id))
        gap = self.skill_gap_service.calculate_gap(user_id)
        existing_skills = self.skill_gap_service.get_learner_skill_records(user_id)
        return {
            "report_type": "skill-gap",
            "title": "Skill Gap Report",
            "generated_at": self._generated_stamp(),
            "learner": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
            },
            "target_role": gap.get("target_role"),
            "completion_percentage": gap.get("completion_percentage", 0.0),
            "summary": {
                "total_required": gap.get("total_required", 0),
                "completed_count": gap.get("completed_count", 0),
                "matched_count": gap.get("matched_count", 0),
                "missing_count": gap.get("missing_count", 0),
                "needs_improvement_count": gap.get("needs_improvement_count", 0),
            },
            "required_skills": gap.get("required_skills", []),
            "existing_skills": existing_skills,
            "missing_skills": gap.get("missing_skills", []),
            "completed_skills": gap.get("completed_skills", []),
        }

    def completed_skills_report(self, user_id: str, start_date: Optional[str] = None, end_date: Optional[str] = None) -> Dict:
        user = sanitize_user(self.storage.get_by_id("users", user_id))
        all_learner_skills = self.skill_gap_service.get_learner_skill_records(user_id)
        completed = []
        for s in all_learner_skills:
            if not s.get("is_completed_verified"):
                continue
            if not within_date_range(s.get("completed_at") or s.get("updated_at"), start_date, end_date):
                continue
            completed.append(
                {
                    "skill_id": s["skill_id"],
                    "skill_name": s["skill_name"],
                    "category": s["category"],
                    "proficiency": s.get("proficiency"),
                    "best_score": s.get("best_score"),
                    "completed_at": s.get("completed_at"),
                    "verification_status": s.get("verification_status"),
                }
            )
        completed.sort(key=lambda x: x.get("completed_at") or "", reverse=True)
        scores = [float(x["best_score"]) for x in completed if x.get("best_score") is not None]
        return {
            "report_type": "completed-skills",
            "title": "Completed Skills Report",
            "generated_at": self._generated_stamp(),
            "date_filter": {"start_date": start_date, "end_date": end_date},
            "learner": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
            },
            "summary": {
                "total_completed": len(completed),
                "assessment_verified": sum(1 for c in completed if c["verification_status"] == "assessment_passed"),
                "trainer_verified": sum(1 for c in completed if c["verification_status"] == "trainer_verified"),
                "average_score": round(sum(scores) / len(scores), 1) if scores else 0.0,
            },
            "completed_skills": completed,
        }

    def activity_report(self, user_id: str, start_date: Optional[str] = None, end_date: Optional[str] = None) -> Dict:
        user = sanitize_user(self.storage.get_by_id("users", user_id))
        courses_map = {c["id"]: c for c in self.storage.read_json("courses")}
        lessons_map = {l["id"]: l for l in self.storage.read_json("lessons")}
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}

        enrollments = [
            e
            for e in self.course_service.get_enrollments(user_id)
            if within_date_range(e.get("last_accessed_at") or e.get("enrolled_at"), start_date, end_date)
        ]

        lesson_logs = []
        total_minutes = 0
        for lp in self.storage.find("lesson_progress", lambda p: p.get("user_id") == user_id):
            ts = lp.get("completed_at") or lp.get("started_at")
            if not within_date_range(ts, start_date, end_date):
                continue
            mins = int(lp.get("time_spent_minutes", 0) or 0)
            total_minutes += mins
            lesson_logs.append(
                {
                    "lesson_id": lp["lesson_id"],
                    "lesson_title": lessons_map.get(lp["lesson_id"], {}).get("title", "Lesson"),
                    "course_title": courses_map.get(lp["course_id"], {}).get("title", "Course"),
                    "status": lp.get("status"),
                    "started_at": lp.get("started_at"),
                    "completed_at": lp.get("completed_at"),
                    "time_spent_minutes": mins,
                }
            )
        lesson_logs.sort(key=lambda x: x.get("completed_at") or x.get("started_at") or "", reverse=True)

        attempts = []
        for a in self.storage.find("assessment_attempts", lambda x: x.get("user_id") == user_id):
            if not within_date_range(a.get("submitted_at"), start_date, end_date):
                continue
            attempts.append(
                {
                    "attempt_id": a["id"],
                    "skill_name": skills_map.get(a.get("skill_id"), {}).get("name", "Skill"),
                    "score": a.get("score"),
                    "passed": a.get("passed"),
                    "submitted_at": a.get("submitted_at"),
                }
            )
        attempts.sort(key=lambda x: x.get("submitted_at") or "", reverse=True)

        activities = [
            act
            for act in self.storage.find("activities", lambda x: x.get("user_id") == user_id)
            if within_date_range(act.get("created_at"), start_date, end_date)
        ]
        activities.sort(key=lambda x: x.get("created_at") or "", reverse=True)

        return {
            "report_type": "activity",
            "title": "Learning Activity Report",
            "generated_at": self._generated_stamp(),
            "date_filter": {"start_date": start_date, "end_date": end_date},
            "learner": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
            },
            "summary": {
                "courses_accessed": len(enrollments),
                "lessons_completed": sum(1 for l in lesson_logs if l["status"] == "completed"),
                "recorded_minutes": total_minutes,
                "assessment_attempts": len(attempts),
                "total_events": len(activities),
            },
            "courses_accessed": [
                {
                    "course_title": e["course"]["title"],
                    "status": e["status"],
                    "progress_percent": e["progress_percent"],
                    "last_accessed_at": e.get("last_accessed_at"),
                }
                for e in enrollments
            ],
            "lessons": lesson_logs,
            "assessment_attempts": attempts,
            "recent_activities": activities[:25],
        }

    def overall_progress_report(self, user_id: str, start_date: Optional[str] = None, end_date: Optional[str] = None) -> Dict:
        user = sanitize_user(self.storage.get_by_id("users", user_id))
        summary = self.progress_service.get_progress_summary(user_id)
        gap = summary["skill_gap"]

        # Build chronological progress timeline from real verified events
        timeline = []
        running_completed = set()
        total_req = max(1, gap.get("total_required", 0))
        req_ids = {s["skill_id"] for s in gap.get("required_skills", [])}

        # Include initial account creation baseline (0%)
        timeline.append(
            {
                "date": (user.get("created_at") or "")[:10],
                "event": "Account created (baseline)",
                "progress_percent": 0.0,
            }
        )

        # Combine passed assessments & trainer verifications
        events = []
        skills_map = {s["id"]: s["name"] for s in self.storage.read_json("skills")}
        for att in self.storage.find("assessment_attempts", lambda a: a.get("user_id") == user_id and a.get("passed")):
            events.append((att.get("submitted_at", ""), att.get("skill_id"), f"Passed {skills_map.get(att.get('skill_id'), 'Skill')} ({att.get('score')}%)"))
        for ver in self.storage.find("skill_verifications", lambda v: v.get("user_id") == user_id and v.get("decision") == "approved"):
            events.append((ver.get("verified_at", ""), ver.get("skill_id"), f"Trainer verified {skills_map.get(ver.get('skill_id'), 'Skill')}"))

        events.sort(key=lambda e: e[0])
        for ts, sid, label in events:
            if sid in req_ids:
                running_completed.add(sid)
            pct = round((len(running_completed) / total_req) * 100, 1) if gap.get("total_required", 0) > 0 else 0.0
            if within_date_range(ts, start_date, end_date):
                timeline.append({"date": ts[:10], "event": label, "progress_percent": pct})

        return {
            "report_type": "overall-progress",
            "title": "Overall Progress Report",
            "generated_at": self._generated_stamp(),
            "date_filter": {"start_date": start_date, "end_date": end_date},
            "learner": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
            },
            "target_role": gap.get("target_role"),
            "initial_progress": 0.0,
            "current_progress": summary["overall_progress"],
            "summary": {
                "completed_skills": summary["completed_skills"],
                "remaining_skills": summary["missing_skills"],
                "total_required_skills": summary["total_required_skills"],
                "courses_enrolled": summary["courses_enrolled"],
                "courses_completed": summary["courses_completed"],
                "lessons_completed": summary["lessons_completed"],
                "average_assessment_score": summary["average_assessment_score"],
                "recorded_minutes": summary["recorded_minutes"],
            },
            "timeline": timeline,
            "assessment_performance": summary["assessment_performance"],
        }

    def export_pdf(self, report_type: str, user_id: str, start_date: Optional[str] = None, end_date: Optional[str] = None) -> bytes:
        if report_type == "skill-gap":
            data = self.skill_gap_report(user_id)
            sections = [
                {
                    "type": "kv",
                    "title": "Learner & Career Goal",
                    "pairs": [
                        ("Learner Name", data["learner"]["full_name"]),
                        ("Email", data["learner"]["email"]),
                        ("Target Role", data["target_role"]["name"] if data["target_role"] else "Not selected"),
                    ],
                },
                {
                    "type": "kpis",
                    "title": "Skill Gap Summary",
                    "items": [
                        ("Completion", f"{data['completion_percentage']}%"),
                        ("Required Skills", str(data["summary"]["total_required"])),
                        ("Completed", str(data["summary"]["completed_count"])),
                        ("Missing", str(data["summary"]["missing_count"])),
                    ],
                },
                {
                    "type": "table",
                    "title": "Required Role Skills Breakdown",
                    "headers": ["Skill", "Category", "Status", "Verification", "Best Score"],
                    "weights": [2.2, 1.5, 1.5, 1.4, 1.0],
                    "rows": [
                        [
                            s["name"],
                            s["category"],
                            s["status"],
                            s["verification_status"].replace("_", " ").title(),
                            f"{s['best_score']}%" if s.get("best_score") is not None else "-",
                        ]
                        for s in data["required_skills"]
                    ],
                },
                {
                    "type": "note",
                    "text": "Formula: Skill Completion % = (Verified Completed Required Skills / Total Required Skills) x 100. Self-declared skills are not counted until verified via assessment (70%+) or trainer approval.",
                },
            ]
            return generate_report_pdf("Skill Gap Report", f"{data['learner']['full_name']} - {data['target_role']['name'] if data['target_role'] else 'Unassigned'}", data["generated_at"], sections)

        if report_type == "completed-skills":
            data = self.completed_skills_report(user_id, start_date, end_date)
            sections = [
                {
                    "type": "kv",
                    "title": "Learner Details",
                    "pairs": [
                        ("Learner Name", data["learner"]["full_name"]),
                        ("Email", data["learner"]["email"]),
                    ],
                },
                {
                    "type": "kpis",
                    "title": "Verification Summary",
                    "items": [
                        ("Total Completed", str(data["summary"]["total_completed"])),
                        ("Assessment Passed", str(data["summary"]["assessment_verified"])),
                        ("Trainer Verified", str(data["summary"]["trainer_verified"])),
                        ("Average Score", f"{data['summary']['average_score']}%"),
                    ],
                },
                {
                    "type": "table",
                    "title": "Completed Skills",
                    "headers": ["Skill", "Category", "Proficiency", "Score", "Verification", "Completed"],
                    "weights": [2.0, 1.3, 1.1, 0.8, 1.4, 1.1],
                    "rows": [
                        [
                            s["skill_name"],
                            s["category"],
                            s.get("proficiency") or "-",
                            f"{s['best_score']}%" if s.get("best_score") is not None else "-",
                            s["verification_status"].replace("_", " ").title(),
                            (s.get("completed_at") or "")[:10] or "-",
                        ]
                        for s in data["completed_skills"]
                    ],
                },
            ]
            return generate_report_pdf("Completed Skills Report", data["learner"]["full_name"], data["generated_at"], sections)

        if report_type == "activity":
            data = self.activity_report(user_id, start_date, end_date)
            sections = [
                {
                    "type": "kpis",
                    "title": "Activity Summary",
                    "items": [
                        ("Courses Accessed", str(data["summary"]["courses_accessed"])),
                        ("Lessons Completed", str(data["summary"]["lessons_completed"])),
                        ("Recorded Time", f"{data['summary']['recorded_minutes']} min"),
                        ("Assessments Taken", str(data["summary"]["assessment_attempts"])),
                    ],
                },
                {
                    "type": "table",
                    "title": "Courses Accessed",
                    "headers": ["Course", "Status", "Progress", "Last Accessed"],
                    "weights": [2.8, 1.2, 1.0, 1.3],
                    "rows": [
                        [c["course_title"], c["status"].replace("_", " ").title(), f"{c['progress_percent']}%", (c.get("last_accessed_at") or "")[:10]]
                        for c in data["courses_accessed"]
                    ],
                },
                {
                    "type": "table",
                    "title": "Recent Lessons",
                    "headers": ["Lesson", "Course", "Status", "Time (min)", "Date"],
                    "weights": [2.2, 1.8, 1.0, 0.9, 1.0],
                    "rows": [
                        [l["lesson_title"], l["course_title"], l["status"].title(), str(l["time_spent_minutes"]), (l.get("completed_at") or l.get("started_at") or "")[:10]]
                        for l in data["lessons"][:20]
                    ],
                },
                {
                    "type": "table",
                    "title": "Assessment Attempts",
                    "headers": ["Skill", "Score", "Result", "Date"],
                    "weights": [2.4, 1.0, 1.1, 1.2],
                    "rows": [
                        [a["skill_name"], f"{a['score']}%", "Passed" if a["passed"] else "Retry", (a.get("submitted_at") or "")[:10]]
                        for a in data["assessment_attempts"][:20]
                    ],
                },
            ]
            return generate_report_pdf("Learning Activity Report", data["learner"]["full_name"], data["generated_at"], sections)

        data = self.overall_progress_report(user_id, start_date, end_date)
        sections = [
            {
                "type": "kv",
                "title": "Overview",
                "pairs": [
                    ("Learner Name", data["learner"]["full_name"]),
                    ("Target Role", data["target_role"]["name"] if data["target_role"] else "Not selected"),
                    ("Initial Progress", f"{data['initial_progress']}%"),
                    ("Current Progress", f"{data['current_progress']}%"),
                ],
            },
            {
                "type": "kpis",
                "title": "Key Progress Indicators",
                "items": [
                    ("Completed Skills", str(data["summary"]["completed_skills"])),
                    ("Remaining Skills", str(data["summary"]["remaining_skills"])),
                    ("Courses Completed", f"{data['summary']['courses_completed']}/{data['summary']['courses_enrolled']}"),
                    ("Avg Assessment", f"{data['summary']['average_assessment_score']}%"),
                ],
            },
            {
                "type": "table",
                "title": "Progress Timeline",
                "headers": ["Date", "Milestone", "Completion %"],
                "weights": [1.3, 3.6, 1.1],
                "rows": [[t["date"], t["event"], f"{t['progress_percent']}%"] for t in data["timeline"]],
            },
        ]
        return generate_report_pdf("Overall Progress Report", data["learner"]["full_name"], data["generated_at"], sections)
