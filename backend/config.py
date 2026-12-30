import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
""" The base directory for the application. """

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "smartlearn-dev-secret-change-in-production")
    DATA_DIR = Path(os.environ.get("SMARTLEARN_DATA_DIR", str(BASE_DIR / "data")))
    BACKUP_DIR = Path(os.environ.get("SMARTLEARN_BACKUP_DIR", str(BASE_DIR / "data" / "backups")))
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
        ).split(",")
        if origin.strip()
    ]
    PASSING_SCORE = int(os.environ.get("PASSING_SCORE", "70"))
    SESSION_TTL_HOURS = int(os.environ.get("SESSION_TTL_HOURS", "168"))
    ADMIN_EMAIL = os.environ.get("SMARTLEARN_ADMIN_EMAIL", "admin@smartlearn.local").strip().lower()
    ADMIN_PASSWORD = os.environ.get("SMARTLEARN_ADMIN_PASSWORD", "Admin@SmartLearn123!")
    ADMIN_NAME = os.environ.get("SMARTLEARN_ADMIN_NAME", "SmartLearn Admin")
    DEBUG = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    HOST = os.environ.get("FLASK_HOST", "0.0.0.0")
    PORT = int(os.environ.get("FLASK_PORT", "5000"))
