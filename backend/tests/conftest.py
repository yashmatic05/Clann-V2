import os
import time
import uuid
import pytest
import requests
from datetime import datetime, timezone, timedelta
from pymongo import MongoClient

from urllib.parse import urlsplit

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
MONGO_URL = os.environ.get("MONGO_URL", "")
DB_NAME = os.environ.get("DB_NAME", "")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")

def require_disposable_integration():
    # Integration tests create and delete records. Require explicit opt-in,
    # loopback API/DB and an explicitly named disposable database.
    try:
        api = urlsplit(BASE_URL)
        mongo = urlsplit(MONGO_URL)
    except ValueError:
        pytest.skip("Invalid local integration configuration")
    if (os.environ.get("CLANN_RUN_LOCAL_INTEGRATION") != "1"
            or api.scheme != "http" or api.hostname not in {"localhost", "127.0.0.1"}
            or mongo.scheme != "mongodb" or mongo.hostname not in {"localhost", "127.0.0.1"}
            or "," in mongo.netloc or mongo.username or mongo.password
            or api.username or api.password
            or not DB_NAME.startswith("clann_integration_")
            or not ADMIN_EMAIL or not ADMIN_PASSWORD):
        pytest.skip("Requires explicit disposable local integration configuration")


@pytest.fixture(scope="session")
def base_url():
    require_disposable_integration()
    return BASE_URL


@pytest.fixture(scope="session")
def mongo_db():
    require_disposable_integration()
    c = MongoClient(MONGO_URL)
    return c[DB_NAME]


@pytest.fixture(scope="session")
def api_client():
    require_disposable_integration()
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(api_client):
    r = api_client.post(f"{BASE_URL}/api/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Content-Type": "application/json", "X-Admin-Token": admin_token}


@pytest.fixture(scope="session")
def seeded_user(mongo_db):
    """Create a test user + session directly in Mongo. Returns dict with user_id/session_token."""
    user_id = f"TEST_user_{uuid.uuid4().hex[:10]}"
    email = f"TEST_{uuid.uuid4().hex[:8]}@example.com"
    session_token = f"TEST_sess_{uuid.uuid4().hex[:16]}"
    mongo_db.users.insert_one({
        "user_id": user_id,
        "email": email,
        "name": "Test User",
        "picture": "",
        "role": "attendee",
        "phone": "",
        "city": "Delhi",
        "profile_complete": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    mongo_db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc),
    })
    yield {"user_id": user_id, "email": email, "session_token": session_token}
    # cleanup
    mongo_db.users.delete_many({"user_id": user_id})
    mongo_db.user_sessions.delete_many({"user_id": user_id})
    mongo_db.saved_events.delete_many({"user_id": user_id})
    mongo_db.registered_events.delete_many({"user_id": user_id})
    mongo_db.event_reminders.delete_many({"user_id": user_id})
    mongo_db.feedback.delete_many({"user_id": user_id})


@pytest.fixture(scope="session")
def auth_headers(seeded_user):
    return {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {seeded_user['session_token']}",
    }
