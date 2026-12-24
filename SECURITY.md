# CLANN — Security Status

Updated 24 December 2026. This is an evidence-based inventory, not certification or a blanket production-ready claim. See Rules.md for engineering boundaries.

## Implemented / evidence

- HTTPS production URLs verified; actual HSTS/other response headers need verification. Checked-in frontend _headers has nosniff and strict-origin-when-cross-origin only.
- Backend admin checks use env-configured bcrypt password hash and signed token TTL. Owner reports rotation and successful login. Separate Google OAuth/user session auth. Some direct API checks covered by isolated tests, not exhaustive authorization testing.
- CORS owner confirmed exact production and localhost origins. Preview access is intentionally restricted. MongoDB Atlas allowlist and scoped app/backup roles previously owner-confirmed; do not broaden access. MongoDB has no SQL-style RLS here; enforce per-document ownership in server queries.
- Image Finder validates destinations and pins public addresses across redirects; mocked tests passed. No unrestricted outbound URLs should be added.
- Encrypted backup path approved, separate read-only principal, signed requests, manually verified restore. Scheduled daily automation health and repeated recovery tests remain open.
- PR #40 removes inherited third-party tracking/session-recording code; Google auth remains separate. PR #41 gives generic unexpected 500s with incident IDs, 422 input redaction, fixed-code crash reports and redacted app logging. No user data in new crash body; provider access logs may retain IP/query metadata.
- Crash report endpoint has fixed schema, size limit, read deadline, approved origin and process-local global quota. Backup requests have their own guard. Neither is general API rate limiting.

## Proposed combined security / release PR (not deployed)

See [security controls](ops/security-controls.md). Exact origin checks for cookie writes, bounded inputs and fixed in-process sensitive endpoint budgets, fail-closed session expiry, role and URL validation, admin POST-only maintenance, fixed-template log events, baseline response headers and isolated PR CI. No database or infrastructure changes. Registry audit blocked; strict CSP and framework/spreadsheet CVEs remain open; verify actual checks and deployed headers before declaring readiness.

## Risks / verification backlog

| Risk | Next verification |
| --- | --- |
| Secrets/history | Scan all refs/history with a proven tool; confirm rotation/revocation for anything ever valid; old material in history remains until separately remediated. Review test fixtures for scanner patterns without printing values. |
| Auth/authorization | Inventory endpoints and test unauthenticated, wrong role, other-user IDs, forged/expired token, mass assignment and destructive actions. Review Google callback, session expiry/revocation, CSRF/cookie settings and admin localStorage token. |
| Abuse | Add approved sensitive-endpoint rate limits and form spam controls; distinguish in-process vs distributed limits, proxy IP trust and free-plan sleep/restarts. |
| Injection/validation | Audit Mongo selectors/operators, URLs, redirects, input size, serialization and external search/prompt integrations; validate response exposure and file/import bounds. |
| Headers | Verify HSTS/CSP, clickjacking, SRI where applicable, HTTPS asset safety; test with real OAuth and image hosts before enforcing strict CSP. |
| Dependencies | Verify package identity, lockfiles, CVEs, Dependabot/CodeQL/secret scanning status and resolve real findings. No assumed clean dashboard. |
| Logging and monitoring | Review provider access logs/retention, audit logging for sensitive admin actions, safe alerting, recovery and report forgery/loss limits. |
| Permissions/storage | Verify actual Atlas roles, network access, backup Drive privacy, account MFA, private storage, third-party integrations. User uploads are not implemented; external image URLs still need rights/privacy review. |
| Legal/privacy | Review child-data, consent, data minimization/deletion/retention and policy claims with appropriate legal input. No direct payments currently. |

Never expose credentials in issues or reports. Do not enable production changes or merge PRs without owner approval. The checklist must be validated against the current release.
