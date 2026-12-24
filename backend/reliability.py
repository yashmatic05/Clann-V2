"""Privacy-minimal operational diagnostics; never log request data or exception text."""
import asyncio
import json
import logging
import time
import uuid

from fastapi import Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger("clann.reliability")
CRASH_CODES = frozenset({"render", "runtime", "unhandled_rejection"})
MAX_REPORT_BYTES = 128
REPORTS_PER_MINUTE = 30


class SafeErrors:
    """Preserve normal responses; catch unexpected errors before response start."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        started = False

        async def safe_send(message):
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
                status = message["status"]
                if status >= 500:
                    route = getattr(scope.get("route"), "path", "unmatched")
                    logger.warning("api_failure status=%d route=%s", status, route)
            await send(message)

        try:
            await self.app(scope, receive, safe_send)
        except Exception:
            incident = uuid.uuid4().hex
            route = getattr(scope.get("route"), "path", "unmatched")
            logger.error("api_exception route=%s incident=%s", route, incident)
            if started:
                # Cannot safely replace a response already on the wire.
                raise RuntimeError("Response interrupted") from None
            response = JSONResponse(
                {"detail": "Internal server error", "error_id": incident},
                status_code=500,
                headers={"Cache-Control": "no-store"},
            )
            await response(scope, receive, send)


def install(app, router, origins):
    allowed_origins = frozenset(origins)
    window_start = time.monotonic()
    attempts = 0

    @app.exception_handler(RequestValidationError)
    async def safe_validation_error(_request, _error):
        # FastAPI's default may echo input and exception context. Keep 422 and
        # its detail-list shape but do not return user-supplied data.
        return JSONResponse(
            {"detail": [{"loc": ["request"], "msg": "Invalid request", "type": "validation_error"}]},
            status_code=422,
            headers={"Cache-Control": "no-store"},
        )

    @router.post("/ops/client-error", include_in_schema=False)
    async def client_error(request: Request):
        nonlocal window_start, attempts
        # Origin is a browser isolation check, not authentication. Treat all
        # reports as untrusted; do not use them as security audit evidence.
        if request.headers.get("origin") not in allowed_origins:
            return Response(status_code=403)
        if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
            return Response(status_code=415)
        now = time.monotonic()
        if now - window_start >= 60:
            window_start, attempts = now, 0
        if attempts >= REPORTS_PER_MINUTE:
            return Response(status_code=429, headers={"Retry-After": "60"})
        attempts += 1
        body = bytearray()
        try:
            async with asyncio.timeout(3):
                async for chunk in request.stream():
                    if len(body) + len(chunk) > MAX_REPORT_BYTES:
                        return Response(status_code=413)
                    body.extend(chunk)
        except TimeoutError:
            return Response(status_code=408)
        try:
            report = json.loads(body)
        except (ValueError, UnicodeError):
            return Response(status_code=400)
        if (
            not isinstance(report, dict)
            or set(report) != {"code"}
            or not isinstance(report["code"], str)
            or report["code"] not in CRASH_CODES
        ):
            return Response(status_code=400)
        logger.warning("client_crash code=%s", report["code"])
        return Response(status_code=204, headers={"Cache-Control": "no-store"})

    # Install before CORS so approved browsers also receive CORS on generic 500s.
    app.add_middleware(SafeErrors)
