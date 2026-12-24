import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app


@pytest.fixture()
def tmp_data_dir(tmp_path):
    return tmp_path / "data"


@pytest.fixture()
def app(tmp_data_dir):
    application = create_app(
        {
            "TESTING": True,
            "DATA_DIR": str(tmp_data_dir),
            "BACKUP_DIR": str(tmp_data_dir / "backups"),
            "ADMIN_EMAIL": "admin@test.local",
            "ADMIN_PASSWORD": "AdminTestPassword1!",
            "ADMIN_NAME": "Test Admin",
            "PASSING_SCORE": 70,
        }
    )
    return application


@pytest.fixture()
def client(app):
    return app.test_client()


def register_learner(client, name="Asha Verma", email="asha@example.com", password="Password123!"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )
    return res


def login_user(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def auth_headers(token: str):
    return {"Authorization": f"Bearer {token}"}
