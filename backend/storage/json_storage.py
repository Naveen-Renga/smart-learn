import json
import os
import shutil
import tempfile
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional


DEFAULT_COLLECTIONS = [
    "users",
    "sessions",
    "roles",
    "skills",
    "learner_skills",
    "courses",
    "lessons",
    "enrollments",
    "lesson_progress",
    "assessments",
    "assessment_attempts",
    "activities",
    "skill_verifications",
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class JSONStorage:
    """Thread-safe, atomic local JSON file storage layer for the SmartLearn prototype."""

    def __init__(self, data_dir: Path, backup_dir: Optional[Path] = None):
        self.data_dir = Path(data_dir)
        self.backup_dir = Path(backup_dir) if backup_dir else self.data_dir / "backups"
        self._locks: Dict[str, threading.RLock] = {}
        self._global_lock = threading.RLock()
        self.ensure_initialized()

    def _get_lock(self, collection: str) -> threading.RLock:
        with self._global_lock:
            if collection not in self._locks:
                self._locks[collection] = threading.RLock()
            return self._locks[collection]

    def _path(self, collection: str) -> Path:
        safe_name = collection.replace(".json", "")
        if not safe_name.replace("_", "").isalnum():
            raise ValueError(f"Invalid collection name: {collection}")
        return self.data_dir / f"{safe_name}.json"

    def ensure_initialized(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        for name in DEFAULT_COLLECTIONS:
            path = self._path(name)
            if not path.exists():
                self.write_json(name, [])

    def backup_collection(self, collection: str) -> Optional[Path]:
        path = self._path(collection)
        if not path.exists():
            return None
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        dest = self.backup_dir / f"{collection}_{stamp}.json"
        shutil.copy2(path, dest)
        return dest

    def read_json(self, collection: str, default: Any = None) -> List[Dict[str, Any]]:
        if default is None:
            default = []
        lock = self._get_lock(collection)
        path = self._path(collection)
        with lock:
            if not path.exists():
                self.write_json(collection, default)
                return list(default)
            try:
                raw = path.read_text(encoding="utf-8").strip()
                if not raw:
                    self.write_json(collection, default)
                    return list(default)
                data = json.loads(raw)
                if not isinstance(data, list):
                    self.backup_collection(collection)
                    self.write_json(collection, default)
                    return list(default)
                return data
            except (json.JSONDecodeError, OSError):
                # Safely back up corrupted file and recover with empty structure
                try:
                    self.backup_collection(collection)
                except OSError:
                    pass
                self.write_json(collection, default)
                return list(default)

    def write_json(self, collection: str, data: List[Dict[str, Any]], create_backup: bool = False) -> None:
        if not isinstance(data, list):
            raise ValueError(f"Collection '{collection}' must be a JSON array.")
        lock = self._get_lock(collection)
        path = self._path(collection)
        with lock:
            self.data_dir.mkdir(parents=True, exist_ok=True)
            if create_backup and path.exists():
                try:
                    self.backup_collection(collection)
                except OSError:
                    pass
            serialized = json.dumps(data, indent=2, ensure_ascii=False)
            # Atomic write via temp file in same directory + os.replace
            fd, tmp_name = tempfile.mkstemp(prefix=f".{collection}_", suffix=".tmp", dir=str(self.data_dir))
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
                    tmp_file.write(serialized)
                    tmp_file.flush()
                    os.fsync(tmp_file.fileno())
                os.replace(tmp_name, path)
            except Exception:
                if os.path.exists(tmp_name):
                    try:
                        os.remove(tmp_name)
                    except OSError:
                        pass
                raise

    def get_by_id(self, collection: str, record_id: str) -> Optional[Dict[str, Any]]:
        if not record_id:
            return None
        for item in self.read_json(collection):
            if item.get("id") == record_id:
                return dict(item)
        return None

    def find(self, collection: str, predicate: Callable[[Dict[str, Any]], bool]) -> List[Dict[str, Any]]:
        return [dict(item) for item in self.read_json(collection) if predicate(item)]

    def find_one(self, collection: str, predicate: Callable[[Dict[str, Any]], bool]) -> Optional[Dict[str, Any]]:
        for item in self.read_json(collection):
            if predicate(item):
                return dict(item)
        return None

    def add_record(
        self,
        collection: str,
        record: Dict[str, Any],
        id_prefix: str = "rec",
    ) -> Dict[str, Any]:
        if not isinstance(record, dict):
            raise ValueError("Record must be a dictionary.")
        lock = self._get_lock(collection)
        with lock:
            items = self.read_json(collection)
            new_record = dict(record)
            if not new_record.get("id"):
                new_record["id"] = f"{id_prefix}_{uuid.uuid4().hex[:12]}"
            elif any(item.get("id") == new_record["id"] for item in items):
                raise ValueError(f"Record with id '{new_record['id']}' already exists in '{collection}'.")
            now = utc_now_iso()
            new_record.setdefault("created_at", now)
            items.append(new_record)
            self.write_json(collection, items)
            return dict(new_record)

    def update_record(
        self,
        collection: str,
        record_id: str,
        updates: Dict[str, Any],
    ) -> Optional[Dict[str, Any]]:
        if not isinstance(updates, dict):
            raise ValueError("Updates must be a dictionary.")
        lock = self._get_lock(collection)
        with lock:
            items = self.read_json(collection)
            updated = None
            for idx, item in enumerate(items):
                if item.get("id") == record_id:
                    merged = dict(item)
                    for key, value in updates.items():
                        if key == "id":
                            continue
                        merged[key] = value
                    merged["updated_at"] = utc_now_iso()
                    items[idx] = merged
                    updated = dict(merged)
                    break
            if updated is not None:
                self.write_json(collection, items)
            return updated

    def delete_record(self, collection: str, record_id: str) -> bool:
        lock = self._get_lock(collection)
        with lock:
            items = self.read_json(collection)
            remaining = [item for item in items if item.get("id") != record_id]
            if len(remaining) == len(items):
                return False
            self.write_json(collection, remaining)
            return True


# Convenience module-level helpers backed by default storage when configured
_default_storage: Optional[JSONStorage] = None


def configure_default_storage(storage: JSONStorage) -> None:
    global _default_storage
    _default_storage = storage


def _require_storage() -> JSONStorage:
    if _default_storage is None:
        raise RuntimeError("JSONStorage has not been configured.")
    return _default_storage


def read_json(collection: str) -> List[Dict[str, Any]]:
    return _require_storage().read_json(collection)


def write_json(collection: str, data: List[Dict[str, Any]]) -> None:
    _require_storage().write_json(collection, data)


def get_by_id(collection: str, record_id: str) -> Optional[Dict[str, Any]]:
    return _require_storage().get_by_id(collection, record_id)


def add_record(collection: str, record: Dict[str, Any], id_prefix: str = "rec") -> Dict[str, Any]:
    return _require_storage().add_record(collection, record, id_prefix=id_prefix)


def update_record(collection: str, record_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    return _require_storage().update_record(collection, record_id, updates)


def delete_record(collection: str, record_id: str) -> bool:
    return _require_storage().delete_record(collection, record_id)
