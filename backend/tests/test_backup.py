"""Synthetic API boundary tests. No hosted calls."""
from pathlib import Path
import hashlib
import hmac
import secrets
import sys
import time
from unittest.mock import AsyncMock, MagicMock, Mock
from urllib.parse import urlunsplit

from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import backup


def app(monkeypatch, enabled=True):
    monkeypatch.setenv("CLANN_BACKUP_ENABLED", "1" if enabled else "0")
    monkeypatch.setenv("CLANN_BACKUP_SECRET", "a" * 64)
    api = FastAPI()
    router = APIRouter(prefix="/api")
    backup.install(router, None)
    api.include_router(router)
    monkeypatch.setattr(backup, "claim", AsyncMock())
    monkeypatch.setattr(backup, "export", Mock(return_value=b"sealed"))
    return api


def headers(offset=0):
    ts = str(int(time.time()) + offset)
    msg = ("POST\n/api/ops/backup\n" + ts).encode()
    return {"X-Clann-Time": ts, "X-Clann-Signature": hmac.new(b"a"*64, msg, "sha256").hexdigest()}


def test_backup_off(monkeypatch):
    with TestClient(app(monkeypatch, False)) as client:
        assert client.post(backup.PATH, headers=headers()).status_code == 404
    backup.export.assert_not_called()


def test_backup_boundary(monkeypatch, caplog):
    with TestClient(app(monkeypatch)) as client:
        for hdr in [{}, headers(-100), headers(100), dict(headers(), **{"X-Clann-Signature": "b"*64})]:
            assert client.post(backup.PATH, headers=hdr).status_code == 401
        assert client.post(backup.PATH, headers=headers(), content=b"custom").status_code == 400
        for key in ("Origin", "Cookie"):
            assert client.post(backup.PATH, headers={**headers(), key: "blocked"}).status_code == 400
        assert client.post(backup.PATH + "?other=1", headers=headers()).status_code == 400
        backup.export.assert_not_called()
        backup.claim.assert_not_awaited()
        response = client.post(backup.PATH, headers=headers())
        assert response.status_code == 200
        assert response.content == b"sealed"
        assert response.headers["cache-control"] == "no-store"
        assert response.headers["x-archive-sha256"] == hashlib.sha256(b"sealed").hexdigest()
        backup.export.side_effect = ValueError("private fixture")
        response = client.post(backup.PATH, headers=headers())
        assert response.status_code == 503 and "private fixture" not in response.text
        assert "reason=UNCLASSIFIED" in caplog.text
        assert "private fixture" not in caplog.text
        backup.export.side_effect = backup.BackupValidationError(
            backup.BackupReason.INVALID_READER_IDENTITY)
        response = client.post(backup.PATH, headers=headers())
        assert response.status_code == 503
        assert response.json() == {"detail": "Backup unavailable"}
        assert "INVALID_READER_IDENTITY" not in response.text
        assert "reason=INVALID_READER_IDENTITY" in caplog.text


def synthetic_uri(*, user="clann_backup", host="demo.mongodb.net", path="/",
                  query="", scheme="mongodb+srv"):
    # Parser inputs only. Each identity gets a fresh, unprovisioned value.
    authority = f"{user}:{secrets.token_urlsafe(24)}@{host}"
    return urlunsplit((scheme, authority, path, query, ""))


def reader_env(uri):
    return dict(CLANN_BACKUP_URI=uri, DB_NAME="test_database",
                MONGO_URL=synthetic_uri(user="clann_backend"))


@pytest.mark.parametrize("change, reason", [
    ({"user": "clann_backend"}, backup.BackupReason.INVALID_READER_IDENTITY),
    ({"host": "other.mongodb.net"}, backup.BackupReason.READER_HOST_MISMATCH),
    ({"path": "/other"}, backup.BackupReason.INVALID_READER_DATABASE),
    ({"query": "tls=false"}, backup.BackupReason.INVALID_READER_OPTION),
    ({"query": "authSource=other"}, backup.BackupReason.INVALID_READER_OPTION),
    ({"scheme": "mongodb"}, backup.BackupReason.READER_HOST_MISMATCH),
    ({"query": "malformed"}, backup.BackupReason.INVALID_READER_URI),
])
def test_reader_scope(change, reason):
    with pytest.raises(backup.BackupValidationError) as exc:
        backup.reader_uri(reader_env(synthetic_uri(**change)))
    assert exc.value.reason is reason


def test_accept_same_cluster_reader():
    uri = synthetic_uri(query="retryWrites=true&w=majority&appName=synthetic&authSource=admin")
    assert backup.reader_uri(reader_env(uri)) == uri


@pytest.mark.parametrize("value", ["not valid base64!", "a" * 64])
def test_invalid_public_key_never_connects(monkeypatch, value):
    client = Mock(side_effect=AssertionError("Must not connect"))
    monkeypatch.setattr(backup, "MongoClient", client)
    with pytest.raises(backup.BackupValidationError) as exc:
        backup.export({"CLANN_BACKUP_PUBLIC_KEY": value})
    assert exc.value.reason is backup.BackupReason.INVALID_PUBLIC_KEY
    client.assert_not_called()


@pytest.mark.parametrize("collection_type, options, index, reason", [
    ("view", {}, {}, backup.BackupReason.UNSUPPORTED_COLLECTION),
    ("collection", {"capped": True}, {}, backup.BackupReason.UNSUPPORTED_COLLECTION),
    ("collection", {}, {"name": "fixture", "unsupported": True},
     backup.BackupReason.UNSUPPORTED_INDEX),
    ("collection", {}, {"name": "_id_"}, backup.BackupReason.UNEXPECTED_DATABASE),
])
def test_catalogue_failure_reason(collection_type, options, index, reason):
    db = MagicMock()
    db.list_collections.return_value = [
        {"name": "events", "type": collection_type, "options": options, "info": {"uuid": "fixture"}}]
    db.__getitem__.return_value.list_indexes.return_value = [index]
    with pytest.raises(backup.BackupValidationError) as exc:
        backup.catalogue(db)
    assert exc.value.reason is reason
