import re
from typing import Tuple

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
VALID_PROFICIENCIES = {"Beginner", "Intermediate", "Advanced"}
VALID_DIFFICULTIES = {"Beginner", "Intermediate", "Advanced"}


def is_valid_email(email: str) -> bool:
    if not email or not isinstance(email, str):
        return False
    return bool(EMAIL_REGEX.match(email.strip()))


def validate_password(password: str) -> Tuple[bool, str]:
    if not password or not isinstance(password, str):
        return False, "Password is required."
    if len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"[0-9]", password):
        return False, "Password must include at least one letter and one number."
    return True, ""


def validate_non_empty_string(value, field_name: str, min_len: int = 1, max_len: int = 200) -> Tuple[bool, str]:
    if not isinstance(value, str):
        return False, f"{field_name} must be text."
    stripped = value.strip()
    if len(stripped) < min_len:
        return False, f"{field_name} is required."
    if len(stripped) > max_len:
        return False, f"{field_name} must be at most {max_len} characters."
    return True, ""


def validate_proficiency(value: str) -> bool:
    return isinstance(value, str) and value in VALID_PROFICIENCIES


def validate_difficulty(value: str) -> bool:
    return isinstance(value, str) and value in VALID_DIFFICULTIES
