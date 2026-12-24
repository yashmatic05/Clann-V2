"""Offline tests using a disposable FastAPI app, never the production DB."""
import logging
import sys
from pathlib import Path

import pytest
from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.testclient import TestClient
from starlette.middleware.cors import CORSMiddleware

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from reliability import install, REPORTS_PER_MINUTE

ORIGIN = "https://clann.example.invalid"
OTHER = "https://other.example.invalid"
PATH = "/api/ops/client-error"
SECRET = "private-fixture-token"

@pytest.fixture
def client():
    app = FastAPI()
    router = APIRouter(prefix="/api")

    @router.get("/broken/{record_id}")
    async def broken(record_id: str):
        raise ValueError(SECRET)

    @router.get("/valid")
    async def valid():
        return {"ok": True}

    @router.get("/auth")
    async def auth():
        raise HTTPException(401, "Not authenticated")

    @router.get("/number/{value}")
    async def number(value: int):
        return {"value": value}

    install(app, router, [ORIGIN])
    app.include_router(router)
    app.add_middleware(CORSMiddleware, allow_origins=[ORIGIN], allow_credentials=True,
                       allow_methods=["*"], allow_headers=["*"])
    return TestClient(app)

def test_generic_exception_is_cors_safe_and_redacted(client, caplog):
    with caplog.at_level(logging.WARNING, logger="clann.reliability"):
        r = client.get("/api/broken/" + SECRET, params={"email": SECRET},
                       headers={"Origin": ORIGIN})
    assert r.status_code == 500
    assert r.headers["access-control-allow-origin"] == ORIGIN
    assert r.json()["detail"] == "Internal server error"
    assert r.json()["error_id"] in caplog.text
    assert SECRET not in r.text and SECRET not in caplog.text
    assert "/api/broken/{record_id}" in caplog.text

def test_normal_and_auth_responses_unchanged(client):
    assert client.get("/api/valid").json() == {"ok": True}
    r = client.get("/api/auth")
    assert r.status_code == 401 and r.json() == {"detail": "Not authenticated"}

def test_validation_does_not_echo_input(client):
    r = client.get("/api/number/" + SECRET)
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], list)
    assert SECRET not in r.text

def test_crash_report_is_fixed_and_bounded(client, caplog):
    with caplog.at_level(logging.WARNING, logger="clann.reliability"):
        assert client.post(PATH, json={"code": "render"}, headers={"Origin": ORIGIN}).status_code == 204
        assert client.post(PATH, json={"code": SECRET}, headers={"Origin": ORIGIN}).status_code == 400
        assert client.post(PATH, json={"code": "render", "extra": SECRET}, headers={"Origin": ORIGIN}).status_code == 400
        assert client.post(PATH, json={"code": "render"}, headers={"Origin": OTHER}).status_code == 403
        assert client.post(PATH, json={"code": "render"}).status_code == 403
        assert client.post(PATH, content=SECRET, headers={"Origin": ORIGIN}).status_code == 415
        assert client.post(PATH, content="!" * 200, headers={"Origin": ORIGIN, "Content-Type": "application/json"}).status_code == 413
    assert "client_crash code=render" in caplog.text
    assert SECRET not in caplog.text

def test_report_quota(client):
    for _ in range(REPORTS_PER_MINUTE):
        assert client.post(PATH, json={"code": "runtime"}, headers={"Origin": ORIGIN}).status_code == 204
    assert client.post(PATH, json={"code": "runtime"}, headers={"Origin": ORIGIN}).status_code == 429
