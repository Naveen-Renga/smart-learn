from conftest import auth_headers, register_learner


def test_ten_career_roles_seeded(client):
    res = client.get("/api/roles")
    assert res.status_code == 200
    roles = res.get_json()["data"]["roles"]
    assert len(roles) == 10
    names = {r["name"] for r in roles}
    assert "Data Analyst" in names
    assert "AI / LLM Engineer" in names
    assert "Android Developer" in names


def test_data_analyst_skill_gap_and_self_declaration_rule(client):
    token = register_learner(client).get_json()["data"]["token"]
    headers = auth_headers(token)

    # Set target role to Data Analyst
    res = client.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=headers)
    assert res.status_code == 200

    # Add Python and SQL (case-insensitive normalization check)
    assert client.post("/api/learner/skills", json={"skill_name": "python", "proficiency": "Intermediate"}, headers=headers).status_code == 201
    assert client.post("/api/learner/skills", json={"skill_name": "SQL", "proficiency": "Beginner"}, headers=headers).status_code == 201

    gap = client.get("/api/learner/skill-gap", headers=headers).get_json()["data"]
    assert gap["total_required"] == 8
    assert gap["matched_count"] == 2
    # Self-declared skills must NOT count as verified completed!
    assert gap["completed_count"] == 0
    assert gap["completion_percentage"] == 0.0
    assert gap["missing_count"] == 8
    matched_names = {s["name"] for s in gap["matched_skills"]}
    assert matched_names == {"Python", "SQL"}
    undeclared_names = {s["name"] for s in gap["undeclared_skills"]}
    assert "Statistics" in undeclared_names
    assert "Power BI" in undeclared_names

    # Change target role to Python Developer and verify recalculation
    res2 = client.put("/api/learner/profile", json={"target_role_id": "rol_python_dev"}, headers=headers)
    assert res2.status_code == 200
    gap2 = res2.get_json()["data"]["skill_gap"]
    assert gap2["target_role"]["name"] == "Python Developer"
    assert gap2["total_required"] == 8
    assert gap2["matched_count"] == 2
    assert any(s["name"] == "Flask" for s in gap2["undeclared_skills"])
