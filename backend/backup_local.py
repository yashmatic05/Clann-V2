"""Start a fresh local MongoDB process for offline recovery and synthetic tests."""
from contextlib import contextmanager
import socket
import subprocess
import time

from pymongo import MongoClient
from pymongo.errors import AutoReconnect, ServerSelectionTimeoutError


@contextmanager
def disposable(exe, folder, *, replica=False):
    folder.mkdir(exist_ok=True)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    uri = f"mongodb://127.0.0.1:{port}/?directConnection=true"
    proc = subprocess.Popen(
        [str(exe), "--dbpath", str(folder), "--bind_ip", "127.0.0.1",
         *(["--replSet", "drill"] if replica else []),
         "--port", str(port), "--wiredTigerCacheSizeGB", "0.25",
         "--setParameter", "diagnosticDataCollectionEnabled=false"],
        stdout=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    client = MongoClient(uri, serverSelectionTimeoutMS=1000)
    owned = False
    try:
        for _ in range(20):
            if proc.poll() is not None:
                raise RuntimeError(f"Mongo startup failed: {proc.returncode}")
            try:
                if client.admin.command("serverStatus")["pid"] != proc.pid:
                    raise RuntimeError("Unexpected local process")
                owned = True
                break
            except ServerSelectionTimeoutError:
                continue
        if not owned:
            raise RuntimeError("Local Mongo did not start")
        if replica:
            client.admin.command("replSetInitiate", {
                "_id": "drill", "members": [{"_id": 0, "host": f"127.0.0.1:{port}"}]})
            for _ in range(100):
                if client.admin.command("hello")["isWritablePrimary"]:
                    break
                time.sleep(0.1)
            else:
                raise RuntimeError("No local primary")
        yield client, uri
    finally:
        try:
            if owned and proc.poll() is None:
                try:
                    client.admin.command("shutdown", force=True, timeoutSecs=2)
                except AutoReconnect:
                    pass
        finally:
            client.close()
            try:
                proc.wait(timeout=15)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait(timeout=10)
                raise
            if proc.returncode:
                raise RuntimeError(f"Mongo did not stop cleanly: {proc.returncode}")
