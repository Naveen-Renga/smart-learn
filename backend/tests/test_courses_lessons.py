from conftest import auth_headers, register_learner


def test_recommendations_enrollment_and_lesson_completion(client):
    token = register_learner(client).get_json()["data"]["token"]
    headers = auth_headers(token)

    client.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=headers)

    # Recommendations should be rule-based and cover Data Analyst missing skills
    rec_res = client.get("/api/learner/recommendations", headers=headers)
    assert rec_res.status_code == 200
    rec_data = rec_res.get_json()["data"]
    assert rec_data["method"] == "rule-based"
    assert len(rec_data["recommendations"]) >= 8

    # Filter by Beginner difficulty
    beg_res = client.get("/api/learner/recommendations?difficulty=Beginner", headers=headers)
    assert beg_res.status_code == 200
    for item in beg_res.get_json()["data"]["recommendations"]:
        assert item["difficulty"] == "Beginner"

    # Enroll in Statistics course
    course = next(c for c in rec_data["recommendations"] if c["related_skill"]["name"] == "Statistics")
    enr_res = client.post(f"/api/learner/courses/{course['id']}/enroll", headers=headers)
    assert enr_res.status_code == 201

    # Complete all lessons in the course
    lessons_res = client.get(f"/api/courses/{course['id']}/lessons", headers=headers)
    lessons = lessons_res.get_json()["data"]["lessons"]
    assert len(lessons) == 3

    for idx, lesson in enumerate(lessons):
        c_res = client.post(
            f"/api/learner/lessons/{lesson['id']}/complete",
            json={"time_spent_minutes": 15},
            headers=headers,
        )
        assert c_res.status_code == 200
        if idx == len(lessons) - 1:
            assert c_res.get_json()["data"]["course_completed"] is True

    # Opening/completing lessons should NOT verify the skill as Completed yet
    gap = client.get("/api/learner/skill-gap", headers=headers).get_json()["data"]
    stats_skill = next(s for s in gap["required_skills"] if s["name"] == "Statistics")
    assert stats_skill["status"] == "Assessment Pending"
    assert stats_skill["is_completed_verified"] is False
    assert gap["completion_percentage"] == 0.0
