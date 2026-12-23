"""End-to-end synthetic exercise on a disposable replica set. No cloud credentials."""
import asyncio
import hashlib
import hmac
import os
import time
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
from unittest.mock import patch
from urllib.parse import urlunsplit

from fastapi import HTTPException
from fastapi.testclient import TestClient
import motor.motor_asyncio
from bson import ObjectId
from bson.decimal128 import Decimal128

from backup import PATH, claim, envelope
from backup_recover import restore_empty
from backup_local import disposable


def synthetic_uri(user):
    # Validate the actual URI shape with throwaway values. The patched client
    # below always connects to the disposable loopback replica set.
    authority = f"{user}:{secrets.token_urlsafe(24)}@example.mongodb.net"
    return urlunsplit(("mongodb+srv", authority, "/", "", ""))


async def check_clock(uri):
    client = motor.motor_asyncio.AsyncIOMotorClient(uri)
    try:
        db = client.clann_test_source
        results = await asyncio.gather(claim(db, 1000), claim(db, 1000), return_exceptions=True)
        assert results.count(None) == 1
        assert any(isinstance(err, HTTPException) and err.status_code == 409 for err in results)
        await claim(db, 1300)
    finally:
        client.close()


def request_archive(env, uri):
    # Exercise the actual ASGI router, clock and response. Only the reader
    # connection is redirected to the synthetic source by the caller.
    secret = secrets.token_hex(32)
    with patch.dict(os.environ, dict(env, MONGO_URL=uri, CLANN_BACKUP_ENABLED="1",
                                    ADMIN_EMAIL="synthetic@example.org", ADMIN_PASSWORD_HASH="unused",
                                    ADMIN_TOKEN_SECRET=secrets.token_hex(32), ADMIN_TOKEN_TTL_HOURS="1",
                                    CLANN_BACKUP_SECRET=secret)):
        import server
        # Never run production seed or repair hooks during a synthetic drill.
        server.app.router.on_startup.clear()
        with TestClient(server.app) as api, patch.dict(os.environ, env):
            stamp = str(int(time.time()))
            message = f"POST\n{PATH}\n{stamp}".encode()
            signature = hmac.new(secret.encode(), message, "sha256").hexdigest()
            headers = {"X-Clann-Time": stamp, "X-Clann-Signature": signature}
            assert api.post(PATH).status_code == 401
            response = api.post(PATH, headers=headers)
            assert response.status_code == 200
            assert response.headers["X-Archive-SHA256"] == hashlib.sha256(response.content).hexdigest()
            assert api.post(PATH, headers=headers).status_code == 409
            return response.content


def main():
    if not __debug__ or len(sys.argv) != 2 or Path(__file__).with_name(".env").exists():
        raise SystemExit("Run with a mongod executable and assertions enabled")
    exe = Path(sys.argv[1]).resolve(strict=True)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        key = root / "recovery.pem"
        password = dict(CLANN_PASSPHRASE=secrets.token_hex(32))
        public = envelope("keygen", b"", key, **password).decode()
        with disposable(exe, root / "source", replica=True) as (client, uri):
            db = client.clann_test_source
            db.events.create_index("event_id", unique=True)
            db.events.insert_many([{"event_id": n, "fee": Decimal128("12.50")} for n in range(502)])
            uid = ObjectId()
            db.users.insert_one({"_id": uid, "name": "Synthetic"})
            db.user_sessions.insert_one({"session_token": "test-only"})
            db.saved_events.insert_one({"user_id": uid, "event_id": 501})
            db.create_collection("empty")
            asyncio.run(check_clock(uri))
            source = {name: list(db[name].find().sort("_id"))
                      for name in ("users", "events", "saved_events", "empty")}
            env = dict(CLANN_BACKUP_PUBLIC_KEY=public, DB_NAME=db.name,
                       MONGO_URL=synthetic_uri("app"),
                       CLANN_BACKUP_URI=synthetic_uri("clann_backup"))

            def local(target, **options):
                assert target == env["CLANN_BACKUP_URI"] and options["tls"]
                from pymongo import MongoClient
                return MongoClient(uri)
            with patch("backup.MongoClient", local):
                sealed = request_archive(env, uri)
        assert b"Synthetic" not in sealed
        bad = bytearray(sealed)
        bad[-4] = 65 if bad[-4] != 65 else 66
        try:
            envelope("open", bytes(bad), key, **password)
        except subprocess.CalledProcessError:
            pass
        else:
            raise AssertionError("Altered ciphertext accepted")
        opened = envelope("open", sealed, key, **password)
        with disposable(exe, root / "restore") as (client, _):
            target = client.clann_restore_fixture
            restore_empty(target, opened)
            assert source == {c: list(target[c].find().sort("_id")) for c in target.list_collection_names()}
            assert target.events.index_information()["event_id_1"]["unique"]
            print("Verified encrypted restore: 502 events, BSON types, indexes, links, empty collection,"
                  " replay rejection, tamper rejection and session exclusion")


if __name__ == "__main__":
    main()
