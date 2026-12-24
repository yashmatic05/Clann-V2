"""Privacy changes tested with fake storage only."""
import asyncio
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "clann_privacy_test")
os.environ.setdefault("ADMIN_EMAIL", "admin@example.invalid")
os.environ.setdefault("ADMIN_PASSWORD_HASH", "not-a-real-hash")
os.environ.setdefault("ADMIN_TOKEN_SECRET", "test-only-fixture-key-not-used-in-production")
import server

def test_new_phone_optional_and_ack_recorded(monkeypatch):
    fake = AsyncMock()
    monkeypatch.setattr(server, "db", fake)
    result = asyncio.run(server.complete_profile(
        server.ProfileComplete(phone="", privacy_notice_version=server.NOTICE_VERSION),
        {"user_id": "fixture"}
    ))
    assert result == {"ok": True}
    values = fake.users.update_one.call_args.args[1]["$set"]
    assert values["phone"] == ""
    assert values["whatsapp_reminder_enabled"] is False
    assert values["profile_notice_version"] == server.NOTICE_VERSION
    assert values["profile_notice_accepted_at"]

def test_existing_values_not_reset_when_omitted(monkeypatch):
    fake = AsyncMock()
    monkeypatch.setattr(server, "db", fake)
    asyncio.run(server.complete_profile(server.ProfileComplete(),
        {"user_id": "fixture", "phone": "+91 9999999999", "whatsapp_reminder_enabled": True}))
    values = fake.users.update_one.call_args.args[1]["$set"]
    assert "phone" not in values and "whatsapp_reminder_enabled" not in values
    assert "profile_notice_version" not in values

def test_explicit_reminder_and_phone_validation(monkeypatch):
    fake = AsyncMock()
    monkeypatch.setattr(server, "db", fake)
    asyncio.run(server.complete_profile(server.ProfileComplete(phone="9999999999", whatsapp_reminder_enabled=True), {"user_id":"fixture"}))
    values = fake.users.update_one.call_args.args[1]["$set"]
    assert values["phone"] == "+91 9999999999" and values["whatsapp_reminder_enabled"] is True
    with pytest.raises(server.HTTPException) as err:
        asyncio.run(server.complete_profile(server.ProfileComplete(phone="123"), {"user_id":"fixture"}))
    assert err.value.status_code == 400

def test_ack_version_and_no_fabricated_acknowledgments():
    assert server.notice_record(None) == {}
    assert server.notice_record("invalid") == {}
    assert server.notice_record(server.NOTICE_VERSION)["privacy_notice_version"] == server.NOTICE_VERSION
    with pytest.raises(ValueError):
        server.OAuthSession(session_id="fixture", privacy_notice_version="invalid")
    assert server.OAuthSession(session_id="fixture").privacy_notice_version is None

def test_status_body_uses_existing_ownership_gate(monkeypatch):
    fake = AsyncMock()
    fake.submissions.find_one.return_value = {"submission_id":"fixture", "status":"pending"}
    monkeypatch.setattr(server, "db", fake)
    result = asyncio.run(server.submission_status_post("fixture", server.SubmissionStatusLookup(email="organizer@example.com")))
    assert result["status"] == "pending"
    assert fake.submissions.find_one.call_args.args[0] == {"submission_id":"fixture", "organizer_email":"organizer@example.com"}

def test_feedback_ack_persists_only_when_given(monkeypatch):
    fake = AsyncMock()
    monkeypatch.setattr(server, "db", fake)
    user = {"user_id":"fixture"}
    result = asyncio.run(server.submit_feedback(server.FeedbackCreate(star_rating=4, feedback_text="fixture", privacy_notice_version=server.NOTICE_VERSION), user))
    assert result["privacy_notice_version"] == server.NOTICE_VERSION
    assert result["privacy_notice_accepted_at"]
    legacy = asyncio.run(server.submit_feedback(server.FeedbackCreate(star_rating=4, feedback_text="fixture"), user))
    assert "privacy_notice_version" not in legacy

