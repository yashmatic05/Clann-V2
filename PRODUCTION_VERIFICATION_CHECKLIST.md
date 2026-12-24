# CLANN — Production Release Verification

For every release, record date, GitHub merge SHA, Netlify published SHA, Render live SHA, tester and outcome. Use **verified**, **owner-confirmed**, **pending**, **not applicable** or **blocked**. Distinguish local/mock tests from production results.

## Before merge (isolated fixtures; no production credentials)

- Confirm GitHub base, full tracked tree, PR diff and approval. Run clean-install dependency and secret checks; review new packages, CodeQL and Dependabot findings.
- Frontend design lint, Jest and strict CI=true build; offline backend unit tests, event-preview, SEO and Drive backup Node tests. Do not run older integration suites with defaults or production endpoints; set isolated data/services first.
- Check direct API authorization, roles, ownership, input validation, rate limits, safe errors, CORS/headers and regression paths relevant to the change.
- Verify preview with non-production fixtures. Production origin is restricted; do not loosen CORS for preview tests. No unreviewed secrets in previews.

- Combined security PR: verify cookie writes on the allowed origin and denial from other origins in isolated fixtures, 429 budgets, safe URL navigation, POST-only admin maintenance, and standalone preview compatibility. See ops/security-controls.md.
- Confirm pinned GitHub Actions workflow passes a clean install using only inert fixtures. If dependency audit cannot run, mark blocked; do not interpret lack of alerts as clean.

## After approved merge

- Confirm both published deploy SHAs (or explicitly document an unchanged service) and health 200. Inspect Render failure logs and Netlify build result.
- Browse home/events/search, filters and event detail. Verify external registration link behavior without registering for a real event; test broken/missing images and empty/loading states.
- Sign in with an owner-approved account; save/unsave, calendar, profile, logout. Verify ordinary user cannot access admin endpoints.
- Owner verifies admin login/dashboard/reload/logout and relevant read-only event/submission views. Test event CRUD, submission/approval/rejection/note, export/import and reminder flows with disposable data ONLY in isolated staging or with explicit production-write approval and cleanup plan.
- Confirm organizer submission ID/tracker/profile views (implemented in source; actual end-to-end status requires test). Do not claim transactional email or WhatsApp messages are sent — not implemented.
- Privacy PR: verify all four policy links, actual acknowledgment version/timestamp when supplied, optional phone, new default-off preferences, no misleading message promise, organizer status POST and legacy localStorage cleanup. Child-related compliance and retention/deletion/legal review remain open. See ops/privacy-readiness.md.
- SEO release: check direct navigation and refresh on every known path; unknown URL returns 404 with custom page, confirmed nonexistent event returns 404/noindex, real event remains 200 with correct OG; root and public routes have distinct metadata and canonical; account/admin/search noindex and excluded from sitemap. Check preview and production builds separately. Verify legal links and consent, responsive/keyboard/contrast checks.
- Dynamic sitemap: verify /api/seo/event-ids exposes only valid upcoming IDs and no admin bypass; /sitemap.xml contains stable paths plus event URLs, excludes past events/private URLs, gracefully falls back when backend is unavailable. Check canonical trailing slashes match Netlify's actual stable route URLs.
- Confirm the two event card variants retain whole-card click, independent save/share/register and keyboard focus. Check reduced-motion footer, network-error retry, and actual footer file size without changing artwork. Audit real listing descriptions and registration deadlines against organizer sources.
- Compare the initial JavaScript bundle and network waterfall, verify lazy admin and calendar chunks load, test search changes quickly and slow/offline event detail recovery. Do not relax CORS or test with real private data.
- Check backup health, latest encrypted archive/digest, failed-run alerts and isolated restore. Never intentionally crash the production app or restore over live data.
- Review safe crash/API logs; provider access metadata still requires retention/access review. No dedicated automatic client-crash alert yet.
- If deployment fails, stop and diagnose; approved revert in GitHub to fix forward. Record actual results in Memory.md/ROADMAP.md.

## Baseline evidence on 24 December 2026

PR #40 owner verified Google login, save/unsave and admin access. PR #41 was merged; Netlify and Render confirmed live on 4d1b8c9b70226cf2d23fd3010737f31780c99b43, health 200. Local 364 frontend, 114 backend, 199 preview, 3 backup checks and strict build passed; production authenticated smoke tests after #41 and first scheduled backup success remain pending. Earlier August reports are historical, not proof of today's deploy.
