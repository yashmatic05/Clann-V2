"""Synthetic API boundary tests. No hosted calls."""
from pathlib import Path
import hashlib
import hmac
import secrets
import sys
import time
from unittest.mock import AsyncMock, Mock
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
    assert not any(route.path == backup.PATH for route in app(monkeypatch, False).routes)


def test_backup_boundary(monkeypatch):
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


def synthetic_uri(*, user="clann_backup", host="demo.mongodb.net", path="/",
                  query="", scheme="mongodb+srv"):
    # Parser inputs only. Each identity gets a fresh, unprovisioned value.
    authority = f"{user}:{secrets.token_urlsafe(24)}@{host}"
    return urlunsplit((scheme, authority, path, query, ""))


def reader_env(uri):
    return dict(CLANN_BACKUP_URI=uri, DB_NAME="test_database",
                MONGO_URL=synthetic_uri(user="clann_backend"))


@pytest.mark.parametrize("change", [
    {"user": "clann_backend"},
    {"host": "other.mongodb.net"},
    {"path": "/other"},
    {"query": "tls=false"},
    {"query": "authSource=other"},
    {"scheme": "mongodb"},
])
def test_reader_scope(change):
    with pytest.raises(ValueError):
        backup.reader_uri(reader_env(synthetic_uri(**change)))


def test_accept_same_cluster_reader():
    uri = synthetic_uri(query="retryWrites=true&w=majority")
    assert backup.reader_uri(reader_env(uri)) == uri
