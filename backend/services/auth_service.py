from typing import Dict, Tuple

from utils.helpers import log_activity, make_initials, sanitize_user, utc_now_iso
from utils.security import create_session, hash_password, revoke_token, verify_password
from utils.validators import is_valid_email, validate_non_empty_string, validate_password


class AuthService:
    def __init__(self, storage, config):
        self.storage = storage
        self.config = config

    def register(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        full_name = (payload.get("full_name") or "").strip()
        email = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""
        confirm_password = payload.get("confirm_password") or ""

        ok, msg = validate_non_empty_string(full_name, "Full name", min_len=2, max_len=100)
        if not ok:
            return False, {}, msg, 400
        if not is_valid_email(email):
            return False, {}, "Please enter a valid email address.", 400
        ok, msg = validate_password(password)
        if not ok:
            return False, {}, msg, 400
        if confirm_password != password:
            return False, {}, "Password and confirm password do not match.", 400

        existing = self.storage.find_one("users", lambda u: u.get("email", "").lower() == email)
        if existing:
            return False, {}, "An account with this email already exists.", 409

        now = utc_now_iso()
        user = self.storage.add_record(
            "users",
            {
                "full_name": full_name,
                "email": email,
                "password_hash": hash_password(password),
                "role": "learner",
                "target_role_id": None,
                "bio": "",
                "avatar_initials": make_initials(full_name),
                "onboarding_completed": False,
                "created_at": now,
                "updated_at": now,
            },
            id_prefix="usr",
        )
        token = create_session(self.storage, user["id"], self.config.SESSION_TTL_HOURS)
        log_activity(
            self.storage,
            user["id"],
            "account_created",
            "Joined SmartLearn",
            f"{full_name} created a learner account.",
        )
        return True, {"user": sanitize_user(user), "token": token}, "Account registered successfully.", 201

    def login(self, payload: Dict) -> Tuple[bool, Dict, str, int]:
        email = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""
        if not email or not password:
            return False, {}, "Email and password are required.", 400

        user = self.storage.find_one("users", lambda u: u.get("email", "").lower() == email)
        if not user or not verify_password(user.get("password_hash", ""), password):
            return False, {}, "Invalid email or password.", 401

        token = create_session(self.storage, user["id"], self.config.SESSION_TTL_HOURS)
        log_activity(
            self.storage,
            user["id"],
            "login",
            "Signed in",
            "Authenticated into SmartLearn workspace.",
        )
        return True, {"user": sanitize_user(user), "token": token}, "Login successful.", 200

    def logout(self, token: str) -> None:
        revoke_token(self.storage, token)

    def update_profile(self, user_id: str, payload: Dict) -> Tuple[bool, Dict, str, int]:
        user = self.storage.get_by_id("users", user_id)
        if not user:
            return False, {}, "User not found.", 404

        updates = {}
        if "full_name" in payload:
            name = (payload.get("full_name") or "").strip()
            ok, msg = validate_non_empty_string(name, "Full name", min_len=2, max_len=100)
            if not ok:
                return False, {}, msg, 400
            updates["full_name"] = name
            updates["avatar_initials"] = make_initials(name)

        if "bio" in payload:
            bio = (payload.get("bio") or "").strip()
            if len(bio) > 500:
                return False, {}, "Bio must be at most 500 characters.", 400
            updates["bio"] = bio

        role_changed = False
        if "target_role_id" in payload:
            role_id = payload.get("target_role_id")
            if role_id in (None, ""):
                updates["target_role_id"] = None
            else:
                role = self.storage.get_by_id("roles", role_id)
                if not role:
                    return False, {}, "Selected career role does not exist.", 404
                if role_id != user.get("target_role_id"):
                    role_changed = True
                updates["target_role_id"] = role_id
                updates["onboarding_completed"] = True

        if "onboarding_completed" in payload:
            updates["onboarding_completed"] = bool(payload["onboarding_completed"])

        if not updates:
            return True, sanitize_user(user), "No changes provided.", 200

        updated = self.storage.update_record("users", user_id, updates)
        if role_changed:
            role = self.storage.get_by_id("roles", updates["target_role_id"])
            log_activity(
                self.storage,
                user_id,
                "goal_updated",
                "Updated Career Goal",
                f"Target career role set to {role['name']}.",
                {"role_id": role["id"]},
            )
        return True, sanitize_user(updated), "Profile updated successfully.", 200
