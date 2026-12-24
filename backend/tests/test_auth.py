from conftest import auth_headers, login_user, register_learner


def test_register_and_no_password_exposure(client):
    res = register_learner(client)
    assert res.status_code == 201
    data = res.get_json()["data"]
    assert "token" in data
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]
    assert data["user"]["email"] == "asha@example.com"
    assert data["user"]["role"] == "learner"


def test_reject_duplicate_email(client):
    assert register_learner(client).status_code == 201
    dup = register_learner(client, name="Asha Duplicate")
    assert dup.status_code == 409
    assert dup.get_json()["success"] is False


def test_login_valid_and_invalid_password(client):
    register_learner(client)
    bad = login_user(client, "asha@example.com", "WrongPass99")
    assert bad.status_code == 401
    good = login_user(client, "asha@example.com", "Password123!")
    assert good.status_code == 200
    assert "password_hash" not in good.get_json()["data"]["user"]


def test_logout_invalidates_token(client):
    token = register_learner(client).get_json()["data"]["token"]
    assert client.get("/api/auth/me", headers=auth_headers(token)).status_code == 200
    assert client.post("/api/auth/logout", headers=auth_headers(token)).status_code == 200
    assert client.get("/api/auth/me", headers=auth_headers(token)).status_code == 401


def test_unauthorized_routes_blocked(client):
    assert client.get("/api/learner/dashboard").status_code == 401
    assert client.get("/api/admin/dashboard").status_code == 401

    token = register_learner(client).get_json()["data"]["token"]
    # Learner cannot access admin endpoints
    assert client.get("/api/admin/dashboard", headers=auth_headers(token)).status_code == 403
    assert client.get("/api/admin/learners", headers=auth_headers(token)).status_code == 403
