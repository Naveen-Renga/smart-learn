from typing import Dict, List, Optional


STATUS_PRIORITY = {
    "Needs Improvement": 45,
    "Not Started": 35,
    "Learning": 25,
    "Assessment Pending": 15,
}


class RecommendationService:
    """Deterministic rule-based course recommendation engine (no AI/ML claims)."""

    def __init__(self, storage, skill_gap_service):
        self.storage = storage
        self.skill_gap_service = skill_gap_service

    def get_recommendations(
        self,
        user_id: str,
        difficulty: Optional[str] = None,
        category: Optional[str] = None,
        max_duration: Optional[float] = None,
        skill_id: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Dict:
        gap = self.skill_gap_service.calculate_gap(user_id)
        if not gap.get("has_target_role"):
            return {
                "has_target_role": False,
                "method": "rule-based",
                "target_role": None,
                "recommendations": [],
                "filters": {"categories": [], "difficulties": ["Beginner", "Intermediate", "Advanced"]},
            }

        target_role_id = gap["target_role"]["id"]
        missing_by_skill = {item["skill_id"]: item for item in gap["missing_skills"]}
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        enrollments_by_course = {
            e["course_id"]: e
            for e in self.storage.read_json("enrollments")
            if e.get("user_id") == user_id
        }

        all_courses = [c for c in self.storage.read_json("courses") if c.get("status", "published") == "published"]
        categories = sorted({c.get("category", "") for c in all_courses if c.get("category")})

        recommendations: List[Dict] = []
        for course in all_courses:
            cid = course["id"]
            enrollment = enrollments_by_course.get(cid)
            # Exclude already completed courses
            if enrollment and enrollment.get("status") == "completed":
                continue

            c_skill_id = course.get("skill_id")
            if c_skill_id not in missing_by_skill:
                continue

            # Apply user filters
            if difficulty and difficulty.lower() != "all" and course.get("difficulty", "").lower() != difficulty.lower():
                continue
            if category and category.lower() != "all" and course.get("category", "").lower() != category.lower():
                continue
            if skill_id and skill_id.lower() != "all" and c_skill_id != skill_id:
                continue
            if max_duration is not None and float(course.get("duration_hours", 0)) > max_duration:
                continue
            if search:
                q = search.strip().lower()
                haystack = f"{course.get('title', '')} {course.get('description', '')} {skills_map.get(c_skill_id, {}).get('name', '')}".lower()
                if q not in haystack:
                    continue

            gap_item = missing_by_skill[c_skill_id]
            skill_status = gap_item["status"]
            score = STATUS_PRIORITY.get(skill_status, 20)
            if target_role_id in course.get("role_ids", []):
                score += 20
            if course.get("difficulty") == "Beginner" and skill_status == "Not Started":
                score += 10
            if skill_status == "Needs Improvement":
                reason = f"Recommended to improve '{gap_item['name']}' after a previous assessment attempt."
                priority_label = "High Priority"
            elif skill_status == "Not Started":
                reason = f"Covers missing required skill '{gap_item['name']}' for {gap['target_role']['name']}."
                priority_label = "High Priority"
            elif skill_status == "Learning":
                reason = f"Continue building '{gap_item['name']}' to reach assessment readiness."
                priority_label = "In Progress"
            else:
                reason = f"Optional review before taking the '{gap_item['name']}' verification assessment."
                priority_label = "Ready to Verify"

            recommendations.append(
                {
                    **course,
                    "related_skill": {
                        "id": c_skill_id,
                        "name": gap_item["name"],
                        "status": skill_status,
                        "assessment_id": gap_item.get("assessment_id"),
                    },
                    "relevance_score": score,
                    "priority_label": priority_label,
                    "relevance_reason": reason,
                    "is_enrolled": enrollment is not None,
                    "enrollment_status": enrollment.get("status") if enrollment else None,
                }
            )

        recommendations.sort(key=lambda r: (-r["relevance_score"], r.get("duration_hours", 0), r.get("title", "")))

        return {
            "has_target_role": True,
            "method": "rule-based",
            "target_role": gap["target_role"],
            "total_missing_skills": gap["missing_count"],
            "recommendations": recommendations,
            "filters": {
                "categories": categories,
                "difficulties": ["Beginner", "Intermediate", "Advanced"],
                "skills": [{"id": s["skill_id"], "name": s["name"]} for s in gap["missing_skills"]],
            },
        }
