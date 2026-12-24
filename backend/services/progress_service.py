from datetime import datetime, timedelta, timezone
from typing import Dict, List

from utils.helpers import parse_iso_date


class ProgressService:
    """Aggregates real learner dashboard metrics and time-series charts from JSON records."""

    def __init__(self, storage, skill_gap_service, recommendation_service, course_service):
        self.storage = storage
        self.skill_gap_service = skill_gap_service
        self.recommendation_service = recommendation_service
        self.course_service = course_service

    def _weekly_activity(self, user_id: str) -> List[Dict]:
        today = datetime.now(timezone.utc).date()
        buckets: Dict[str, Dict] = {}
        ordered_days = []
        for offset in range(6, -1, -1):
            day = today - timedelta(days=offset)
            key = day.isoformat()
            ordered_days.append(key)
            buckets[key] = {
                "date": key,
                "label": day.strftime("%a"),
                "lessons": 0,
                "assessments": 0,
                "total": 0,
            }

        for lp in self.storage.find("lesson_progress", lambda p: p.get("user_id") == user_id and p.get("status") == "completed"):
            dt = parse_iso_date(lp.get("completed_at"))
            if dt and dt.date().isoformat() in buckets:
                buckets[dt.date().isoformat()]["lessons"] += 1
                buckets[dt.date().isoformat()]["total"] += 1

        for att in self.storage.find("assessment_attempts", lambda a: a.get("user_id") == user_id):
            dt = parse_iso_date(att.get("submitted_at"))
            if dt and dt.date().isoformat() in buckets:
                buckets[dt.date().isoformat()]["assessments"] += 1
                buckets[dt.date().isoformat()]["total"] += 1

        return [buckets[k] for k in ordered_days]

    def get_progress_summary(self, user_id: str) -> Dict:
        gap = self.skill_gap_service.calculate_gap(user_id)
        enrollments = self.course_service.get_enrollments(user_id)
        attempts = sorted(
            self.storage.find("assessment_attempts", lambda a: a.get("user_id") == user_id),
            key=lambda x: x.get("submitted_at", ""),
        )
        completed_lessons = self.storage.find(
            "lesson_progress",
            lambda lp: lp.get("user_id") == user_id and lp.get("status") == "completed",
        )
        total_minutes = sum(int(lp.get("time_spent_minutes", 0) or 0) for lp in completed_lessons)

        courses_enrolled = len(enrollments)
        courses_completed = sum(1 for e in enrollments if e.get("status") == "completed")
        avg_score = round(sum(float(a.get("score", 0)) for a in attempts) / len(attempts), 1) if attempts else 0.0

        # Build status breakdown for chart
        status_counts = {
            "Completed": 0,
            "Assessment Pending": 0,
            "Learning": 0,
            "Needs Improvement": 0,
            "Not Started": 0,
        }
        for s in gap.get("required_skills", []):
            st = s.get("status", "Not Started")
            status_counts[st] = status_counts.get(st, 0) + 1

        skill_status_chart = [
            {"name": k, "value": v} for k, v in status_counts.items() if v > 0
        ]

        # Assessment performance chart
        skills_map = {s["id"]: s["name"] for s in self.storage.read_json("skills")}
        assessment_chart = [
            {
                "name": f"{skills_map.get(a.get('skill_id'), 'Skill')[:12]}",
                "fullName": skills_map.get(a.get("skill_id"), "Skill"),
                "score": a.get("score", 0),
                "passed": a.get("passed", False),
                "date": (a.get("submitted_at") or "")[:10],
            }
            for a in attempts[-10:]
        ]

        # Course completion chart
        course_chart = [
            {
                "name": e["course"]["title"].replace("Mastering ", "")[:14],
                "progress": e["progress_percent"],
            }
            for e in enrollments[:8]
        ]

        recent_activities = sorted(
            self.storage.find("activities", lambda act: act.get("user_id") == user_id),
            key=lambda x: x.get("created_at", ""),
            reverse=True,
        )[:10]

        return {
            "overall_progress": gap.get("completion_percentage", 0.0),
            "total_required_skills": gap.get("total_required", 0),
            "completed_skills": gap.get("completed_count", 0),
            "skills_in_progress": gap.get("in_progress_count", 0),
            "needs_improvement_skills": gap.get("needs_improvement_count", 0),
            "missing_skills": gap.get("missing_count", 0),
            "courses_enrolled": courses_enrolled,
            "courses_completed": courses_completed,
            "lessons_completed": len(completed_lessons),
            "recorded_minutes": total_minutes,
            "average_assessment_score": avg_score,
            "total_assessment_attempts": len(attempts),
            "passed_assessments": sum(1 for a in attempts if a.get("passed")),
            "skill_status_chart": skill_status_chart,
            "weekly_activity": self._weekly_activity(user_id),
            "assessment_performance": assessment_chart,
            "course_completion_chart": course_chart,
            "recent_activities": recent_activities,
            "skill_gap": gap,
        }

    def get_dashboard(self, user_id: str) -> Dict:
        progress = self.get_progress_summary(user_id)
        recs = self.recommendation_service.get_recommendations(user_id)
        enrollments = self.course_service.get_enrollments(user_id)
        continue_learning = [e for e in enrollments if e.get("status") != "completed"][:3]
        return {
            **progress,
            "recommended_courses": recs.get("recommendations", [])[:4],
            "continue_learning": continue_learning,
        }
