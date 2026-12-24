"""ASGI protections for CLANN. Fixed per-process budgets; no untrusted proxy IPs."""
import asyncio
import logging
import time
from starlette.datastructures import Headers, MutableHeaders
from starlette.requests import Request
from starlette.responses import JSONResponse

logger = logging.getLogger("clann.security")
MAX_BODY = 256 * 1024
WINDOW_SECONDS = 60
# Budgets are intentionally independent; no DB writes or external dependencies.
BUDGETS = {"admin_login": 20, "auth_exchange": 120, "submission": 60,
           "submission_status": 120, "feedback": 60, "image_finder": 120,
           "whatsapp_reminder": 120, "seo_event_ids": 60}


def bucket(path, method):
    if method == "GET" and path == "/api/seo/event-ids":
        return "seo_event_ids"
    if method in {"GET", "POST"} and path.startswith("/api/submissions/") and path.endswith("/status"):
        return "submission_status"
    if method != "POST":
        return None
    if path.startswith("/api/events/") and path.endswith("/whatsapp-remind"):
        return "whatsapp_reminder"
    return {"/api/admin/login": "admin_login", "/api/auth/session": "auth_exchange",
            "/api/submissions": "submission", "/api/feedback": "feedback",
            "/api/admin/fetch-image": "image_finder"}.get(path)


class SecurityControls:
    def __init__(self, app, origins):
        self.app = app
        self.origins = frozenset(origins)
        self.windows = {}

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope["path"].rstrip("/")
        method = scope["method"]
        is_api = path == "/api" or path.startswith("/api/")
        headers = Headers(scope=scope)
        label = bucket(path, method)
        audit = is_api and (path.startswith("/api/admin/") or (
            method in {"POST", "PUT", "PATCH", "DELETE"} and
            any(h in headers for h in ("x-admin-token",))))
        async def secured_send(message):
            if message["type"] == "http.response.start":
                h = MutableHeaders(scope=message)
                h["X-Content-Type-Options"] = "nosniff"
                h["X-Frame-Options"] = "DENY"
                h["Referrer-Policy"] = "no-referrer"
                if is_api:
                    h["Cache-Control"] = "no-store"
                if audit:
                    route = getattr(scope.get("route"), "path", "unmatched")
                    logger.info("admin_request method=%s route=%s status=%d", method, route, message["status"])
            await send(message)

        async def reject(status, detail, extra=None):
            await JSONResponse({"detail": detail}, status_code=status, headers=extra)(
                scope, receive, secured_send)

        # Backup and crash ingestion already have custom signed/origin, body,
        # timeout and quota controls; leave their request contracts untouched.
        own_guards = path in {"/api/ops/backup", "/api/ops/client-error"}
        unsafe = method not in {"GET", "HEAD", "OPTIONS"}
        if is_api and unsafe and not own_guards:
            origin = headers.get("origin")
            cookie = Request(scope).cookies.get("session_token")
            # Browser writes require the exact configured origin. A cookie
            # without Origin is not accepted; native bearer clients need no cookie.
            if (origin is not None and origin not in self.origins) or (cookie is not None and origin is None):
                await reject(403, "Request origin not allowed")
                return

        if label:
            now = time.monotonic()
            start, count = self.windows.get(label, (now, 0))
            if now - start >= WINDOW_SECONDS:
                start, count = now, 0
            if count >= BUDGETS[label]:
                await reject(429, "Too many requests", {"Retry-After": str(max(1, int(WINDOW_SECONDS - (now - start)) + 1))})
                return
            self.windows[label] = (start, count + 1)

        if is_api and unsafe and not own_guards:
            # Cap real bytes as well as advertised Content-Length, including
            # chunked input. Nothing reaches handler JSON parsing above this cap.
            declared = headers.get("content-length")
            if declared is not None:
                try:
                    size = int(declared)
                    if size < 0:
                        raise ValueError()
                except ValueError:
                    await reject(400, "Invalid content length")
                    return
                if size > MAX_BODY:
                    await reject(413, "Request too large")
                    return
            body = bytearray()
            original_receive = receive
            try:
                async with asyncio.timeout(10):
                    while True:
                        message = await original_receive()
                        if message["type"] == "http.disconnect":
                            return
                        body.extend(message.get("body", b""))
                        if len(body) > MAX_BODY:
                            await reject(413, "Request too large")
                            return
                        if not message.get("more_body", False):
                            break
            except TimeoutError:
                await reject(408, "Request timed out")
                return
            sent = False
            async def bounded_receive():
                nonlocal sent
                if not sent:
                    sent = True
                    return {"type": "http.request", "body": bytes(body), "more_body": False}
                return await original_receive()
            receive = bounded_receive

        await self.app(scope, receive, secured_send)
