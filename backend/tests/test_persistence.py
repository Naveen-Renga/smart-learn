from app import create_app
from conftest import auth_headers, login_user, register_learner


def test_data_persists_across_backend_restart(tmp_data_dir):
    config = {
        "TESTING": True,
        "DATA_DIR": str(tmp_data_dir),
        "BACKUP_DIR": str(tmp_data_dir / "backups"),
        "ADMIN_EMAIL": "admin@persist.local",
        "ADMIN_PASSWORD": "AdminPersist1!",
    }

    # Instance 1: Register learner, set goal, add skill, complete lesson
    app1 = create_app(config)
    c1 = app1.test_client()
    token1 = register_learner(c1, name="Persist User", email="persist@example.com").get_json()["data"]["token"]
    h1 = auth_headers(token1)
    c1.put("/api/learner/profile", json={"target_role_id": "rol_data_analyst"}, headers=h1)
    c1.post("/api/learner/skills", json={"skill_name": "Python", "proficiency": "Intermediate"}, headers=h1)
    c1.post("/api/learner/lessons/lsn_python_1/complete", json={"time_spent_minutes": 20}, headers=h1)

    # Instance 2: Brand-new Flask app reading the exact same JSON data directory
    app2 = create_app(config)
    c2 = app2.test_client()
    login_res = login_user(c2, "persist@example.com", "Password123!")
    assert login_res.status_code == 200
    h2 = auth_headers(login_res.get_json()["data"]["token"])

    profile = c2.get("/api/learner/profile", headers=h2).get_json()["data"]
    assert profile["user"]["full_name"] == "Persist User"
    assert profile["target_role"]["name"] == "Data Analyst"
    assert len(profile["skills"]) == 1
    assert profile["skills"][0]["skill_name"] == "Python"

    prog = c2.get("/api/learner/progress", headers=h2).get_json()["data"]
    assert prog["lessons_completed"] == 1
    assert prog["recorded_minutes"] == 20

#sucessfully