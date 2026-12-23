"""Offline key creation and isolated recovery. No Atlas URI or production targets."""
import argparse
import getpass
import gzip
import hashlib
import hmac
import io
from pathlib import Path
import struct
import sys
import uuid

from bson import BSON
from bson.raw_bson import RawBSONDocument

from backup import MAX_OUTPUT, MAX_RAW, SKIP, envelope
from backup_local import disposable


def restore_empty(db, compressed):
    if not db.name.startswith("clann_restore_") or db.list_collection_names():
        raise ValueError("Require a new restore database")
    with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as z:
        data = z.read(MAX_RAW + 1)
    if len(data) > MAX_RAW:
        raise ValueError("Oversized archive")
    stream = io.BytesIO(data)

    def record():
        prefix = stream.read(4)
        length, = struct.unpack("<i", prefix)
        if length < 5 or length > len(data):
            raise ValueError("Invalid BSON length")
        raw = prefix + stream.read(length - 4)
        if len(raw) != length:
            raise ValueError("Truncated backup")
        return raw

    manifest = BSON(record()).decode()
    if manifest["version"] != 1:
        raise ValueError("Unsupported version")
    names = set()
    for item in manifest["collections"]:
        name, count = item["name"], item["count"]
        if name in names | SKIP or name.startswith("system.") or count < 0:
            raise ValueError("Invalid collection")
        names.add(name)
        coll = db.create_collection(name)
        for start in range(0, count, 100):
            coll.insert_many([RawBSONDocument(record()) for _ in range(min(100, count - start))])
        for index in item["indexes"]:
            options = dict(index)
            keys = list(options.pop("key").items())
            coll.create_index(keys, **options)
        if coll.count_documents({}) != count:
            raise ValueError("Restore count mismatch")
    if stream.read(1) or not {"users", "events"} <= names:
        raise ValueError("Unexpected archive contents")
    return manifest


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="operation", required=True)
    create = commands.add_parser("keygen")
    create.add_argument("key", type=Path)
    recovery = commands.add_parser("restore")
    for name in ("key", "archive", "mongod", "new_directory"):
        recovery.add_argument(name, type=Path)
    recovery.add_argument("--sha256", required=True)
    args = parser.parse_args()
    if args.key.resolve().is_relative_to(Path(__file__).resolve().parents[1]):
        raise SystemExit("Keep the private key outside the checkout")
    if not sys.stdin.isatty():
        raise SystemExit("Use an interactive terminal for key operations")
    phrase = getpass.getpass("Offline key passphrase: ")
    if args.operation == "keygen":
        if len(phrase) < 20 or phrase != getpass.getpass("Confirm passphrase: "):
            raise SystemExit("Use matching passphrases of at least 20 characters")
        print("Public recipient (Render):", envelope(
            "keygen", b"", args.key, CLANN_PASSPHRASE=phrase).decode())
        return
    folder = args.new_directory.resolve()
    if folder.is_relative_to(Path(__file__).resolve().parents[1]):
        raise SystemExit("Restore outside the checkout")
    if args.archive.stat().st_size > MAX_OUTPUT:
        raise SystemExit("Unexpected archive size")
    data = args.archive.read_bytes()
    if not hmac.compare_digest(hashlib.sha256(data).hexdigest(), args.sha256):
        raise SystemExit("Digest mismatch")
    payload = envelope("open", data, args.key, CLANN_PASSPHRASE=phrase)
    folder.mkdir(mode=0o700, exist_ok=False)
    with disposable(args.mongod.resolve(strict=True), folder) as (client, _):
        db = client["clann_restore_" + uuid.uuid4().hex]
        result = restore_empty(db, payload)
        print("Recovered", len(result["collections"]), "collections in", db.name)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        raise SystemExit("Operation failed: " + type(exc).__name__ +
                         ". Discard any incomplete local restore securely.") from None
