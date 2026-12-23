"""Small, opt-in encrypted logical exports. No client-supplied database or key."""
import base64
import gzip
import hashlib
import hmac
import logging
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
from urllib.parse import parse_qsl, unquote, urlsplit

from bson import BSON
from bson.raw_bson import RawBSONDocument
from fastapi import HTTPException, Request, Response
from pymongo import MongoClient, timeout
from pymongo.errors import DuplicateKeyError
from starlette.concurrency import run_in_threadpool

PATH = "/api/ops/backup"
MAX_RAW = 24 * 1024 * 1024
MAX_OUTPUT = 8 * 1024 * 1024
SKIP = {"user_sessions", "_clann_backup_clock"}
LOG = logging.getLogger("clann.audit")


def envelope(mode, data, key_path=None, **variables):
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node runtime required")
    args = [node, str(Path(__file__).with_name("backup-envelope.cjs")), mode]
    if key_path is not None:
        args.append(str(key_path))
    # The helper never inherits Mongo credentials, NODE_OPTIONS or signing material.
    env = {k: os.environ[k] for k in ("SystemRoot", "PATH") if k in os.environ}
    result = subprocess.run(args, input=data, capture_output=True, env=dict(env, **variables),
                            timeout=30, check=True)
    return result.stdout


def catalogue(db):
    result = {}
    for row in db.list_collections():
        name = row["name"]
        if name in SKIP or name.startswith("system."):
            continue
        if row["type"] != "collection" or row.get("options"):
            raise ValueError("Unsupported collection configuration")
        indexes = []
        for spec in db[name].list_indexes():
            if spec["name"] == "_id_":
                continue
            if set(spec) - {"v", "ns", "key", "name", "unique", "sparse", "expireAfterSeconds",
                            "partialFilterExpression", "background"}:
                raise ValueError("Unsupported index")
            indexes.append({k: v for k, v in spec.items() if k not in ("v", "ns", "background")})
        result[name] = {"indexes": indexes, "id": row["info"]["uuid"]}
    if not {"events", "users"} <= result.keys():
        raise ValueError("Unexpected CLANN database")
    return result


def snapshot(db):
    # Length-prefixed BSON records preserve BSON types without JSON conversion.
    before = catalogue(db)
    body = bytearray()
    records = []
    with db.client.start_session(snapshot=True) as session:
        for name in sorted(before):
            count = 0
            collection = db[name].with_options(
                codec_options=db.codec_options.with_options(document_class=RawBSONDocument))
            with collection.find({}, session=session, batch_size=100) as cursor:
                for row in cursor:
                    if len(body) + len(row.raw) > MAX_RAW:
                        raise ValueError("Backup size limit")
                    body.extend(row.raw)
                    count += 1
            records.append({"name": name, "count": count, "indexes": before[name]["indexes"]})
    if catalogue(db) != before:
        raise RuntimeError("Schema changed during backup")
    meta = BSON.encode({"version": 1, "database": db.name, "collections": records,
                        "created": int(time.time())})
    if len(meta) + len(body) > MAX_RAW:
        raise ValueError("Backup size limit")
    return gzip.compress(meta + body, compresslevel=5)


def reader_uri(env):
    # Pin the backup connection to the application's existing Atlas deployment.
    # Validate before any DNS or MongoDB operation. Never fall back to app credentials.
    app = urlsplit(env["MONGO_URL"])
    uri = env["CLANN_BACKUP_URI"]
    reader = urlsplit(uri)
    name = env["DB_NAME"]
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,63}", name) or name.lower() in {"admin", "config", "local"}:
        raise ValueError("Expected application database")
    if (app.scheme != "mongodb+srv" or not app.hostname or not app.username
            or not re.fullmatch(r"[a-z0-9.-]+\.mongodb\.net", app.hostname)
            or reader.scheme != app.scheme or reader.hostname != app.hostname
            or reader.port is not None or not reader.password or reader.fragment
            or reader.path not in ("", "/", "/" + name)
            or reader.username != "clann_backup" or unquote(app.username) == reader.username
            or "\\" in uri or any(ord(c) <= 32 or ord(c) == 127 for c in uri)):
        raise ValueError("Separate Atlas backup identity required")
    allowed = {"retrywrites", "w", "appname", "authsource"}
    for key, value in parse_qsl(reader.query, strict_parsing=True, keep_blank_values=True):
        if key.lower() not in allowed or (key.lower() == "authsource" and value != "admin"):
            raise ValueError("Unsupported backup connection option")
    return uri


def export(env):
    public = env["CLANN_BACKUP_PUBLIC_KEY"]
    if not 384 <= len(base64.b64decode(public, validate=True)) <= 2048:
        raise ValueError("Invalid public key")
    uri = reader_uri(env)
    with MongoClient(uri, tls=True, maxPoolSize=2, serverSelectionTimeoutMS=4500,
                     connectTimeoutMS=4500, socketTimeoutMS=15000) as client, timeout(50):
        payload = snapshot(client[env["DB_NAME"]])
    sealed = envelope("seal", payload, CLANN_RECIPIENT=public)
    if not sealed or len(sealed) > MAX_OUTPUT:
        raise ValueError("Encrypted output size limit")
    return sealed


def authenticate(headers, secret, now):
    ts = headers.get("x-clann-time", "")
    sig = headers.get("x-clann-signature", "")
    if not re.fullmatch(r"[0-9a-f]{64}", secret):
        raise HTTPException(503, "Backup unavailable")
    if not re.fullmatch(r"[0-9]{10}", ts) or abs(int(ts) - now) > 90:
        raise HTTPException(401, "Invalid backup request")
    message = f"POST\n{PATH}\n{ts}".encode("ascii")
    expected = hmac.new(secret.encode("ascii"), message, "sha256").hexdigest()
    if not re.fullmatch("[0-9a-f]{64}", sig) or not hmac.compare_digest(sig, expected):
        raise HTTPException(401, "Invalid backup request")
    return int(ts)


async def claim(db, stamp):
    # One atomic high-water mark across workers and restarts. The app identity
    # can update this record. The backup identity never needs write privileges.
    try:
        await db["_clann_backup_clock"].update_one(
            {"_id": "export", "stamp": {"$lte": stamp - 300}},
            {"$set": {"stamp": stamp}}, upsert=True)
    except DuplicateKeyError:
        raise HTTPException(409, "Backup already requested") from None


def install(router, db):
    if os.getenv("CLANN_BACKUP_ENABLED") != "1":
        return

    @router.post("/ops/backup", include_in_schema=False)
    async def run_backup(request: Request):
        if (request.url.path != PATH or request.url.query
                or "cookie" in request.headers or "origin" in request.headers):
            raise HTTPException(400, "Invalid backup request")
        stamp = authenticate(request.headers, os.getenv("CLANN_BACKUP_SECRET", ""), int(time.time()))
        async for chunk in request.stream():
            if chunk:
                raise HTTPException(400, "Invalid backup request")
        try:
            await claim(db, stamp)
            result = await run_in_threadpool(export, os.environ)
        except HTTPException:
            raise
        except Exception as exc:
            LOG.error("event=backup_failed type=%s", type(exc).__name__)
            raise HTTPException(503, "Backup unavailable") from None
        return Response(result, media_type="application/jose", headers={
            "Cache-Control": "no-store", "X-Archive-SHA256": hashlib.sha256(result).hexdigest()})
