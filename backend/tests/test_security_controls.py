"""Offline tests: no hosted request, real credentials, or database connection."""
import asyncio
import logging
import os
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import AsyncMock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from security_controls import SecurityControls, MAX_BODY, BUDGETS

ORIGIN = "https://clann.example.invalid"

def client():
    app = FastAPI()
    for path in ("/api/admin/login", "/api/submissions", "/api/auth/session",
                 "/api/ops/backup", "/api/plain"):
        app.add_api_route(path, lambda: {"ok": True}, methods=["POST"])
    app.add_middleware(SecurityControls, origins=[ORIGIN])
    return TestClient(app)

def test_origin_and_cookie_checks():
    with client() as c:
        assert c.post("/api/plain", headers={"Origin": ORIGIN, "Cookie": "session_token=fixture"}).status_code == 200
        assert c.post("/api/plain", headers={"Origin": "https://evil.invalid", "Cookie": "session_token=fixture"}).status_code == 403
        assert c.post("/api/plain", headers={"Cookie": "session_token=fixture"}).status_code == 403
        assert c.post("/api/plain", headers={"Origin": "null"}).status_code == 403
        assert c.post("/api/plain", headers={"Authorization": "Bearer fixture"}).status_code == 200
        assert c.post("/api/ops/backup").status_code == 200

def test_separate_rate_limits_and_no_proxy_spoofing():
    with client() as c:
        for i in range(BUDGETS["admin_login"]):
            assert c.post("/api/admin/login", headers={"X-Forwarded-For": f"192.0.2.{i}"}).status_code == 200
        r = c.post("/api/admin/login")
        assert r.status_code == 429 and int(r.headers["retry-after"]) > 0
        assert c.post("/api/submissions").status_code == 200

def test_body_limit_and_security_headers():
    with client() as c:
        assert c.post("/api/plain", content=b"x"*(MAX_BODY + 1)).status_code == 413
        assert c.post("/api/plain", content=iter([b"x"*MAX_BODY, b"x"])).status_code == 413
        r = c.post("/api/plain", json={"value": "normal"})
        assert r.status_code == 200
        assert r.headers["cache-control"] == "no-store"
        assert r.headers["x-frame-options"] == "DENY"
        assert r.headers["x-content-type-options"] == "nosniff"

def test_log_uses_route_template_not_user_input(caplog):
    app = FastAPI()
    @app.post("/api/admin/item/{item_id}")
    async def update(item_id: str):
        return {"ok": True}
    app.add_middleware(SecurityControls, origins=[ORIGIN])
    with caplog.at_level(logging.INFO, logger="clann.security"), TestClient(app) as c:
        assert c.post("/api/admin/item/private-fixture", headers={"X-Admin-Token":"private-token"}).status_code == 200
    assert "/api/admin/item/{item_id}" in caplog.text
    assert "private-fixture" not in caplog.text and "private-token" not in caplog.text

def test_actual_server_auth_and_input_boundaries(monkeypatch):
    os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
    os.environ.setdefault("DB_NAME", "clann_security_test")
    os.environ.setdefault("ADMIN_EMAIL", "admin@example.invalid")
    os.environ.setdefault("ADMIN_PASSWORD_HASH", "$2b$12$fixture-not-a-real-password-hash")
    os.environ.setdefault("ADMIN_TOKEN_SECRET", "unit-test-only-nonproduction-signing-key")
    import server
    # No startup, shutdown, or actual DB operations.
    with monkeypatch.context() as m:
        m.setattr(server.app.router, "on_startup", [])
        m.setattr(server.app.router, "on_shutdown", [])
        with TestClient(server.app) as c:
            assert c.get("/api/admin/stats").status_code == 401
            assert c.get("/api/saved").status_code == 401
            assert c.post("/api/events", json={}).status_code in (401, 422)
            assert c.get("/api/admin/remove-duplicates").status_code == 405
            assert c.get("/api/admin/backfill-event-ids").status_code == 405
            assert c.post("/api/admin/remove-duplicates").status_code == 401
            assert c.post("/api/admin/backfill-event-ids").status_code == 401
            assert c.post("/api/auth/session", json={"session_id": {"$ne": None}}).status_code == 422
            assert c.post("/api/auth/session", json={"session_id": "bad\nheader"}).status_code == 400
        with pytest.raises(ValueError):
            server.ProfileComplete(phone="fixture", role="admin")
        assert server.ProfileComplete(phone="fixture", role="organizer").role == "organizer"
        fake = AsyncMock()
        m.setattr(server, "db", fake)
        for expiry in (None, {}, "not-a-date", datetime.now(timezone.utc)-timedelta(days=1)):
            fake.user_sessions.find_one.return_value = {"user_id":"fixture", "expires_at":expiry}
            assert asyncio.run(server.get_current_user(None, "fixture", None)) is None
        fake.users.find_one.assert_not_called()
        fake.user_sessions.find_one.return_value = {"user_id":"fixture", "expires_at":datetime.now(timezone.utc)+timedelta(days=1)}
        fake.users.find_one.return_value = {"user_id":"fixture"}
        assert asyncio.run(server.get_current_user(None, "fixture", None)) == {"user_id":"fixture"}
        asyncio.run(server.find_duplicate_event("$title"))
        assert fake.events.find_one.call_args.args[0]["$expr"]["$eq"][1] == {"$literal": "$title"}

def test_event_urls_and_profile_roles():
    import server
    assert server.EventUpdate(external_link=" https://example.invalid/event ").external_link == "https://example.invalid/event"
    assert server.EventUpdate(image_url="").image_url == ""
    for url in ("javascript:alert(1)", "data:text/html,foo", "//example.invalid",
                "https://user:pass@example.invalid", "https://example.invalid/\nfoo"):
        with pytest.raises(ValueError):
            server.EventUpdate(external_link=url)
        with pytest.raises(ValueError):
            server.EventUpdate(image_url=url)
