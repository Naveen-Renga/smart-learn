from .auth_routes import auth_bp
from .learner_routes import learner_bp
from .role_routes import role_bp
from .skill_routes import skill_bp
from .recommendation_routes import recommendation_bp
from .course_routes import course_bp
from .assessment_routes import assessment_bp
from .progress_routes import progress_bp
from .report_routes import report_bp
from .admin_routes import admin_bp

ALL_BLUEPRINTS = [
    auth_bp,
    learner_bp,
    role_bp,
    skill_bp,
    recommendation_bp,
    course_bp,
    assessment_bp,
    progress_bp,
    report_bp,
    admin_bp,
]
