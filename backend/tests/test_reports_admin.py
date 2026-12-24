from conftest import auth_headers, login_user, register_learner


def test_four_reports_and_pdf_exports(app, client):
    token = register_learner(client).get_json()["data"]["token"]
    headers = auth_headers(token)
    client.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=headers)

    # Pass SQL assessment so reports have verified data
    sql_asm = app.config["STORAGE"].get_by_id("assessments", "asm_sql")
    answers = {q["id"]: q["correct_index"] for q in sql_asm["questions"]}
    client.post("/api/assessments/asm_sql/submit", json={"answers": answers}, headers=headers)

    for endpoint in ("skill-gap", "completed-skills", "activity", "overall-progress"):
        res = client.get(f"/api/reports/{endpoint}", headers=headers)
        assert res.status_code == 200
        assert res.get_json()["success"] is True

        pdf_res = client.get(f"/api/reports/{endpoint}?format=pdf", headers=headers)
        assert pdf_res.status_code == 200
        assert pdf_res.mimetype == "application/pdf"
        assert pdf_res.data.startswith(b"%PDF-1.4")
        assert b"%%EOF" in pdf_res.data

    comp = client.get("/api/reports/completed-skills", headers=headers).get_json()["data"]
    assert comp["summary"]["total_completed"] == 1
    assert comp["completed_skills"][0]["skill_name"] == "SQL"


def test_admin_verify_skill_and_crud(client):
    learner_token = register_learner(client).get_json()["data"]["token"]
    l_headers = auth_headers(learner_token)
    client.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=l_headers)
    add_res = client.post("/api/learner/skills", json={"skill_name": "Excel", "proficiency": "Advanced"}, headers=l_headers)
    ls_id = add_res.get_json()["data"]["learner_skill"]["id"]

    # Admin login
    admin_res = login_user(client, "admin@test.local", "AdminTestPassword1!")
    assert admin_res.status_code == 200
    a_headers = auth_headers(admin_res.get_json()["data"]["token"])

    # Admin verifies Excel manually -> learner completion becomes 12.5% (1/8)
    ver_res = client.post(
        f"/api/admin/skills/{ls_id}/verify",
        json={"decision": "approved", "note": "Verified Excel PivotTable assignment."},
        headers=a_headers,
    )
    assert ver_res.status_code == 200
    assert ver_res.get_json()["data"]["skill_gap"]["completion_percentage"] == 12.5

    # Admin course CRUD
    c_res = client.post(
        "/api/admin/courses",
        json={
            "title": "Applied Excel Dashboards",
            "description": "Build executive dashboards in Excel.",
            "skill_id": "skl_excel",
            "difficulty": "Intermediate",
            "duration_hours": 5,
        },
        headers=a_headers,
    )
    assert c_res.status_code == 201
    cid = c_res.get_json()["data"]["id"]
    assert client.put(f"/api/admin/courses/{cid}", json={"duration_hours": 7}, headers=a_headers).status_code == 200
    assert client.delete(f"/api/admin/courses/{cid}", headers=a_headers).status_code == 200

    # Admin analytics
    dash = client.get("/api/admin/dashboard", headers=a_headers).get_json()["data"]
    assert dash["total_learners"] == 1
    assert dash["total_roles"] == 10
    assert dash["total_verifications"] == 1
