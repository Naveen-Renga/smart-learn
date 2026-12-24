from typing import Dict, List, Optional, Tuple

from utils.helpers import log_activity, utc_now_iso


class AssessmentService:
    """Server-side assessment delivery (hiding answers) and grading engine."""

    def __init__(self, storage, skill_gap_service, passing_score: int = 70):
        self.storage = storage
        self.skill_gap_service = skill_gap_service
        self.passing_score = passing_score

    def list_assessments(self, user_id: Optional[str] = None) -> List[Dict]:
        assessments = self.storage.read_json("assessments")
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        attempts_by_asm: Dict[str, List[Dict]] = {}
        if user_id:
            for a in self.storage.find("assessment_attempts", lambda x: x.get("user_id") == user_id):
                attempts_by_asm.setdefault(a.get("assessment_id"), []).append(a)

        gap_skill_ids = set()
        if user_id:
            gap = self.skill_gap_service.calculate_gap(user_id)
            if gap.get("has_target_role"):
                gap_skill_ids = {s["skill_id"] for s in gap["required_skills"]}

        result = []
        for asm in assessments:
            skill = skills_map.get(asm.get("skill_id"), {})
            attempts = sorted(
                attempts_by_asm.get(asm["id"], []),
                key=lambda x: x.get("submitted_at", ""),
                reverse=True,
            )
            best_score = max((a.get("score", 0) for a in attempts), default=None)
            passed = any(a.get("passed") for a in attempts)
            result.append(
                {
                    "id": asm["id"],
                    "skill_id": asm.get("skill_id"),
                    "skill_name": skill.get("name", "Unknown Skill"),
                    "category": skill.get("category", "General"),
                    "title": asm.get("title"),
                    "description": asm.get("description"),
                    "passing_score": asm.get("passing_score", self.passing_score),
                    "question_count": len(asm.get("questions", [])),
                    "in_target_role": asm.get("skill_id") in gap_skill_ids,
                    "attempts_count": len(attempts),
                    "best_score": best_score,
                    "passed": passed,
                    "last_attempt_at": attempts[0].get("submitted_at") if attempts else None,
                }
            )
        result.sort(key=lambda x: (not x["in_target_role"], x["passed"], x["skill_name"].lower()))
        return result

    def get_assessment_for_learner(self, assessment_id: str) -> Optional[Dict]:
        """Return assessment questions WITHOUT correct_index or explanation."""
        asm = self.storage.get_by_id("assessments", assessment_id)
        if not asm:
            return None
        skill = self.storage.get_by_id("skills", asm.get("skill_id", ""))
        safe_questions = [
            {
                "id": q["id"],
                "prompt": q["prompt"],
                "options": q["options"],
            }
            for q in asm.get("questions", [])
        ]
        return {
            "id": asm["id"],
            "skill_id": asm.get("skill_id"),
            "skill_name": skill["name"] if skill else "Skill",
            "category": skill["category"] if skill else "General",
            "title": asm.get("title"),
            "description": asm.get("description"),
            "passing_score": asm.get("passing_score", self.passing_score),
            "question_count": len(safe_questions),
            "questions": safe_questions,
        }

    def submit_assessment(self, user_id: str, assessment_id: str, answers: Dict) -> Tuple[bool, Dict, str, int]:
        asm = self.storage.get_by_id("assessments", assessment_id)
        if not asm:
            return False, {}, "Assessment not found.", 404

        questions = asm.get("questions", [])
        if not questions:
            return False, {}, "This assessment has no questions configured.", 400
        if not isinstance(answers, dict):
            return False, {}, "Answers must be submitted as a mapping of question ID to option index.", 400

        passing_score = int(asm.get("passing_score", self.passing_score))
        correct_count = 0
        question_results = []
        sanitized_answers = {}

        for q in questions:
            qid = q["id"]
            raw_choice = answers.get(qid)
            selected_index = None
            if raw_choice is not None:
                try:
                    idx = int(raw_choice)
                    if 0 <= idx < len(q.get("options", [])):
                        selected_index = idx
                except (TypeError, ValueError):
                    selected_index = None
            sanitized_answers[qid] = selected_index
            is_correct = selected_index is not None and selected_index == q.get("correct_index")
            if is_correct:
                correct_count += 1
            question_results.append(
                {
                    "question_id": qid,
                    "prompt": q["prompt"],
                    "options": q["options"],
                    "selected_index": selected_index,
                    "correct_index": q["correct_index"],
                    "is_correct": is_correct,
                    "explanation": q.get("explanation", ""),
                }
            )

        total = len(questions)
        score = round((correct_count / total) * 100, 1)
        passed = score >= passing_score
        now = utc_now_iso()
        skill_id = asm.get("skill_id")
        skill = self.storage.get_by_id("skills", skill_id or "")

        attempt = self.storage.add_record(
            "assessment_attempts",
            {
                "user_id": user_id,
                "assessment_id": assessment_id,
                "skill_id": skill_id,
                "answers": sanitized_answers,
                "score": score,
                "passed": passed,
                "correct_count": correct_count,
                "total_questions": total,
                "passing_score": passing_score,
                "submitted_at": now,
            },
            id_prefix="att",
        )

        # Update learner_skills strictly based on verified backend grading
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
                        "proficiency": "Intermediate" if passed else "Beginner",
                        "self_assessed": False,
                        "status": "Completed" if passed else "Needs Improvement",
                        "verification_status": "assessment_passed" if passed else "unverified",
                        "best_score": score,
                        "completed_at": now if passed else None,
                        "updated_at": now,
                    },
                    id_prefix="lsk",
                )
            else:
                prev_best = ls.get("best_score")
                best_score = score if prev_best is None else max(float(prev_best), score)
                already_verified = ls.get("verification_status") in {"assessment_passed", "trainer_verified"}
                updates = {"best_score": best_score}
                if passed:
                    updates["status"] = "Completed"
                    if ls.get("verification_status") != "trainer_verified":
                        updates["verification_status"] = "assessment_passed"
                    updates["completed_at"] = ls.get("completed_at") or now
                elif not already_verified:
                    updates["status"] = "Needs Improvement"
                    updates["verification_status"] = "unverified"
                self.storage.update_record("learner_skills", ls["id"], updates)

        gap = self.skill_gap_service.calculate_gap(user_id)
        skill_name = skill["name"] if skill else "Skill"
        feedback = (
            f"Great work! You passed the {skill_name} assessment with {score}%. This skill is now verified as Completed."
            if passed
            else f"You scored {score}%, which is below the {passing_score}% passing threshold. Review the explanations below and try again."
        )

        log_activity(
            self.storage,
            user_id,
            "assessment_passed" if passed else "assessment_failed",
            f"{'Passed' if passed else 'Attempted'} {skill_name} Assessment",
            f"Scored {score}% ({correct_count}/{total} correct).",
            {"assessment_id": assessment_id, "skill_id": skill_id, "score": score, "passed": passed},
        )

        return (
            True,
            {
                "attempt": attempt,
                "assessment_title": asm.get("title"),
                "skill_name": skill_name,
                "score": score,
                "passing_score": passing_score,
                "passed": passed,
                "correct_count": correct_count,
                "total_questions": total,
                "feedback": feedback,
                "results": question_results,
                "updated_skill_gap": {
                    "completion_percentage": gap.get("completion_percentage", 0.0),
                    "completed_count": gap.get("completed_count", 0),
                    "missing_count": gap.get("missing_count", 0),
                    "total_required": gap.get("total_required", 0),
                },
            },
            "Assessment graded successfully.",
            200,
        )

    def get_history(self, user_id: str) -> List[Dict]:
        attempts = self.storage.find("assessment_attempts", lambda a: a.get("user_id") == user_id)
        assessments_map = {a["id"]: a for a in self.storage.read_json("assessments")}
        skills_map = {s["id"]: s for s in self.storage.read_json("skills")}
        result = []
        for att in attempts:
            asm = assessments_map.get(att.get("assessment_id"), {})
            skill = skills_map.get(att.get("skill_id"), {})
            result.append(
                {
                    **att,
                    "assessment_title": asm.get("title", "Assessment"),
                    "skill_name": skill.get("name", "Skill"),
                    "category": skill.get("category", "General"),
                }
            )
        result.sort(key=lambda x: x.get("submitted_at", ""), reverse=True)
        return result
