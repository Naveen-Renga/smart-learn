from conftest import auth_headers, register_learner


def test_assessment_hides_answers_and_grades_server_side(app, client):
    token = register_learner(client).get_json()["data"]["token"]
    headers = auth_headers(token)
    client.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=headers)

    asm_id = "asm_python"
    get_res = client.get(f"/api/assessments/{asm_id}", headers=headers)
    assert get_res.status_code == 200
    asm_payload = get_res.get_json()["data"]
    assert len(asm_payload["questions"]) == 5
    # Must NEVER expose correct_index or explanation before submission
    for q in asm_payload["questions"]:
        assert "correct_index" not in q
        assert "explanation" not in q

    # Pull actual stored answers in test only to verify fail & pass grading
    stored_asm = app.config["STORAGE"].get_by_id("assessments", asm_id)

    # 1. Fail attempt (all wrong)
    wrong_answers = {q["id"]: (q["correct_index"] + 1) % len(q["options"]) for q in stored_asm["questions"]}
    fail_res = client.post(f"/api/assessments/{asm_id}/submit", json={"answers": wrong_answers}, headers=headers)
    assert fail_res.status_code == 200
    fail_data = fail_res.get_json()["data"]
    assert fail_data["passed"] is False
    assert fail_data["score"] == 0.0
    assert fail_data["updated_skill_gap"]["completed_count"] == 0

    gap_after_fail = client.get("/api/learner/skill-gap", headers=headers).get_json()["data"]
    py_after_fail = next(s for s in gap_after_fail["required_skills"] if s["name"] == "Python")
    assert py_after_fail["status"] == "Needs Improvement"

    # 2. Pass attempt (4/5 = 80% >= 70%)
    good_answers = {}
    for idx, q in enumerate(stored_asm["questions"]):
        good_answers[q["id"]] = q["correct_index"] if idx < 4 else (q["correct_index"] + 1) % len(q["options"])
    pass_res = client.post(f"/api/assessments/{asm_id}/submit", json={"answers": good_answers}, headers=headers)
    assert pass_res.status_code == 200
    pass_data = pass_res.get_json()["data"]
    assert pass_data["passed"] is True
    assert pass_data["score"] == 80.0
    # 1 out of 8 Data Analyst required skills verified = 12.5%
    assert pass_data["updated_skill_gap"]["completed_count"] == 1
    assert pass_data["updated_skill_gap"]["completion_percentage"] == 12.5

    # History contains both attempts
    hist = client.get("/api/learner/assessment-history", headers=headers).get_json()["data"]["attempts"]
    assert len(hist) == 2
