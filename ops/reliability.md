# Reliability operations

- In Render → clann-backend → Logs, filter for **client_crash** (render, runtime,
  unhandled_rejection), **api_exception** (route template and incident ID)
  or **api_failure** (route template and HTTP status). The existing Render
  health check and failure notifications remain unchanged.
- Client crashes are best-effort, at most one per code per page load, with
  no cookies, referrer, URLs, stack traces, identifiers, or error objects
  in the report. The backend accepts only three fixed codes and approved
  browser origins, with a three-second body-read deadline. Origin is not authentication: reports are forgeable,
  and the per-process global quota may be exhausted by an abusive caller.
  It is not an infrastructure-wide rate limiter. Offline/blocked requests,
  startup before JS, and failures of the backend itself cannot be reported.
- Review repeated crashes and correlate server incident IDs if reported
  by a user. Do not request passwords, tokens, or raw browser console dumps.
- Application diagnostic logs are intentionally narrow; provider access
  logs, existing third-party auth infrastructure, and runtime logs may
  still contain request metadata such as IPs. Review retention and access
  separately. There are no new alerts or guaranteed delivery/retention.
- Deploy after owner approval. Verify anonymous event browse/search,
  Google sign-in, save/unsave, logout, admin login, dashboard refresh,
  and backup health. Do not intentionally crash the production application.
  Use isolated unit tests for failure injection.
