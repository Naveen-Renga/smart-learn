import sys
from pathlib import Path

from flask import Flask
from flask_cors import CORS

# Ensure local modules resolve cleanly when launched directly or via pytest
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from config import Config
from routes import ALL_BLUEPRINTS
from seed import seed_database
from services import (
    AdminService,
    AssessmentService,
    AuthService,
    CourseService,
    ProgressService,
    RecommendationService,
    ReportService,
    SkillGapService,
)
from storage.json_storage import JSONStorage, configure_default_storage
from utils.helpers import api_error, api_success


def create_app(config_override: dict = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if config_override:
        app.config.update(config_override)

    data_dir = Path(app.config["DATA_DIR"])
    backup_dir = Path(app.config.get("BACKUP_DIR", data_dir / "backups"))
    storage = JSONStorage(data_dir=data_dir, backup_dir=backup_dir)
    configure_default_storage(storage)

    class _Cfg:
        pass

    cfg = _Cfg()
    for key in dir(Config):
        if key.isupper():
            setattr(cfg, key, app.config.get(key, getattr(Config, key)))

    # Safe idempotent seed on startup
    seed_database(storage, cfg)

    # Wire services with explicit dependencies
    skill_gap_service = SkillGapService(storage, passing_score=cfg.PASSING_SCORE)
    recommendation_service = RecommendationService(storage, skill_gap_service)
    course_service = CourseService(storage)
    assessment_service = AssessmentService(storage, skill_gap_service, passing_score=cfg.PASSING_SCORE)
    progress_service = ProgressService(storage, skill_gap_service, recommendation_service, course_service)
    report_service = ReportService(storage, skill_gap_service, course_service, progress_service)
    auth_service = AuthService(storage, cfg)
    admin_service = AdminService(storage, skill_gap_service)

    app.config["STORAGE"] = storage
    app.config["SERVICES"] = {
        "auth": auth_service,
        "skill_gap": skill_gap_service,
        "recommendation": recommendation_service,
        "course": course_service,
        "assessment": assessment_service,
        "progress": progress_service,
        "report": report_service,
        "admin": admin_service,
    }

    CORS(
        app,
        resources={r"/api/*": {"origins": cfg.CORS_ORIGINS}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    # Register blueprints
    for bp in ALL_BLUEPRINTS:
        app.register_blueprint(bp)

    @app.get("/api/health")
    def health():
        return api_success({"status": "healthy", "storage": "json"}, "SmartLearn API is running.")

    @app.get("/api/public/stats")
    def public_stats():
        """Real catalog counts from persistent JSON files for the Landing Page."""
        return api_success(
            {
                "career_roles": len(storage.read_json("roles")),
                "skills": len(storage.read_json("skills")),
                "courses": len([c for c in storage.read_json("courses") if c.get("status", "published") == "published"]),
                "lessons": len(storage.read_json("lessons")),
                "assessments": len(storage.read_json("assessments")),
                "learners": len([u for u in storage.read_json("users") if u.get("role") == "learner"]),
            }
        )

    @app.errorhandler(404)
    def not_found(_err):
        return api_error("The requested endpoint was not found.", 404)

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return api_error("HTTP method not allowed for this endpoint.", 405)

    @app.errorhandler(500)
    def internal_error(_err):
        return api_error("An unexpected server error occurred.", 500)

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
