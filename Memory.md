# CLANN — Working Memory

Updated 24 December 2026. This is a concise progress log, not a place for secrets or raw user information. Keep evidence and unresolved checks explicit; read the actual repository before making changes.

## Baseline

- GitHub repository: yashmatic05/Clann-V2, production branch master.
- Verified starting commit for documentation: 4d1b8c9b70226cf2d23fd3010737f31780c99b43 (merged PR #41), 203 tracked files.
- Production frontend: https://clann.netlify.app; backend: https://clann-backend.onrender.com. Netlify and Render were confirmed live on that commit; Render health returned 200. Authenticated smoke tests after #41 are still pending.
- Stack: React 19, React Router 7, Tailwind/CRACO; FastAPI/Motor; MongoDB Atlas. See ARCHITECTURE.md.

## Verified milestones / owner confirmations

- PR #46 live on Netlify and Render at 9e43b63. Public sitemap matched the event feed. Signed-in saved events and admin views verified; owner confirmed the test event was removed from Saved Events. The proposed security update refreshes SheetJS, FastAPI and Starlette. Verify GitHub checks and both production deploys after owner approval; the first scheduled backup remains a separate check.
- 25 December 2026: P1a mobile light home header prepared locally from the PR #48 merge (`6289a03`) on branch `arena/995054f7-clann-v2`, batch not pushed. The five founder Figma SVGs were taken byte-identical from `founder/p1a-header-assets` at `7441ef0` and committed on their own (`6f1462b`) before any code. `MobileHomeHeader.jsx` + `.css` mount only inside `html.light` below 768px, where the legacy Navbar wrapper becomes `display:none` (so it leaves layout and the keyboard order); everywhere else the wrapper stays `display:contents` and the Navbar is unchanged. Logo, `/calendar` and `/profile` (`/auth` for guests) stay real links; the bell and the location pencil are LOCAL_ONLY prototypes that only toggle local status copy and make no request. Local evidence: 30 MobileHomeHeader tests pass (real navigation, profile-field fallbacks, five asset paths, flag-off slots, status toggling and Escape, no network, CSS geometry, Home integration with legacy test ids intact); the full suite reports 414 passed with 3 suites unable to run because `xlsx` is missing (`cdn.sheetjs.com` is unreachable here, so the production build is blocked by the same module); `npm run lint:design` passes. No push, PR, merge or deploy. Browser verification at 375/430/768/1280 in both themes and the built-page asset load were NOT performed (no headless browser available).
### P1a — blocked checks to close before the batch PR

- Production build: not runnable in this sandbox. `xlsx` resolves to `cdn.sheetjs.com` and `@emergentbase/visual-edits` to `assets.emergent.sh`, and both hosts are unreachable, so `npm run build` stops at `Module not found: Can't resolve 'xlsx'`. Nothing in P1a caused it; re-run the strict build in a normal environment and treat it as unverified until then.
- Three test suites cannot run without `xlsx`: `src/pages/AdminPanel.test.js`, `src/components/admin/image-finder.test.js`, `src/components/admin/image-finder-flow.test.js`. The other 17 suites and all 414 tests pass.
- Browser checks: no headless browser is available here, so these are unverified and must be done at batch review — 375x812 and 1280x800 in light and dark, the 430px reference width, theme isolation at 375 dark / 768 / 1280, real keyboard order (Logo, Calendar, Notifications, Profile, Edit location), the status announcement, and the five SVGs loading in a built page.
- Branch `arena/995054f7-clann-v2` stays local: no push, no PR, no deploy until the founder approves the finished P1a-P1c batch.

- 25 December 2026: P0 mobile-light foundation prepared locally from the PR #47 merge. It adds only scoped opt-in `html.light .clann-mobile-light` tokens/type below 768px, six same-origin `@font-face` declarations, Tailwind `clann-*` color/radius/spacing keys, DESIGN_SYSTEM.md section P0 and guardrail coverage; no markup, routes, handlers or page opt-in, so current pages should be unchanged. Branch remains unpushed pending founder approval. Apple sign-in is deferred and not implemented.

- Admin password was replaced with bcrypt hash-based configuration, owner verified admin login. Old exposed material must not be reused; historical Git exposure is not erased by editing current files.
- Atlas: owner confirmed no wildcard IP rule; app and backup identities separately scoped, with old privileged identity removed (previous session). Actual grants/network rules require periodic recheck.
- PRs #37–39: optional encrypted Google Drive backups, Image Finder connection pinning and backup diagnostics. Owner manually downloaded and digest-verified a JWE backup, then restored six collections into an isolated recovery database; owner reported match. Four Apps Script triggers installed; scheduled success and retention/restore cadence still require verification.
- PR #40: removed inherited runtime/analytics and session-recording configuration; preserved Google authentication; corrected admin effect dependency. Production deployed; owner confirmed Google login, save/unsave and admin dashboard.
- PR #41: crash boundary, bounded fixed-code first-party crash reports, redacted runtime diagnostics, generic unexpected 500/errors, 422 input redaction. Offline 364 frontend, 114 backend, 199 preview and 3 backup checks passed. Strict build passed; no new paid provider. Netlify and Render deployment verified; no deliberate production crash or authenticated smoke test performed by agent.
- 24 December 2026: documentation reconciliation found missing root PRD, Rules, Phases, Design and Memory. Existing uppercase ARCHITECTURE.md and DESIGN_SYSTEM.md retained as canonical; this docs-only PR restores context, replaces stale status statements and release checklist. PR #42 owner-confirmed merged; GitHub master e3dfc1c3e311b93aebb18c0a77aa069faf6fd5ae verified.

- Proposed combined security/release PR: scoped API origins/limits, session and input hardening, safe external links, admin POST maintenance, fixed-template logs, baseline headers and offline CI. Local backend/edge/backup tests passed, final frontend verification recorded in PR. Registry audit blocked; strict CSP, runtime CVEs, production smoke checks and automated backup proof remain open. See ops/security-controls.md.

- PR #43 merged on master c4257a8edb19566e60fdf64439622b66cb07459c; GitHub offline workflow succeeded. Deployed SHAs and owner-authenticated smoke tests remain to be verified.
- Proposed combined privacy/legal PR: four policy routes and footer access, UI acknowledgment and versioned server timestamp evidence, optional phone and new default-off reminder preference, accurate no-delivery copy, minimized organizer browser storage and status POST. Owner confirmed contact and explicitly deferred child account compliance decision. See ops/privacy-readiness.md; not yet deployed.

- PR #44 merged on GitHub master 389ad150a1cac66a133d9f0ce15d2e8d18b8cec4; offline workflow succeeded. Confirm live Netlify/Render commits and authenticated policy/profile flows before marking deployed.
- Proposed combined SEO/performance/reliability PR adds static route metadata, public sitemap/robots, noindex private routes, 404 handling, code splitting and targeted async/accessibility fixes. No new paid service, no UI redesign. See ops/seo-readiness.md for test gates.

- PR #45 merged on master 1059ee119118351edf8ea060749a8d0e66250bcd; GitHub offline workflow succeeded and Netlify published that commit. Live homepage/catalogue, public privacy, sitemap/robots and missing-path page/noindex verified. Render was still on #44 (no backend change in #45).
- Final readiness proposal: bounded upcoming-event sitemap, canonical trailing slash alignment, home load/error request cleanup, independently accessible event-card controls, reduced-motion footer and lossless build-only footer asset compression. Offline tests and strict build recorded in the PR. Live baseline at 320/375/768/1024/1440 showed no document horizontal overflow; 375px search and detail worked, with zero images missing alt attribute in sampled home/detail. This is a sample, not a full WCAG or all-route audit.
- Content review found the Hyperbloom listing has import-review text and a registration deadline after its listed event date; another sampled event also shows deadline after event date. Owner must verify source and correct or unpublish entries manually; no production records modified. The scheduled backup success is still not independently evidenced. See ops/final-readiness.md.

## Decisions

- Owner approves all changes before they go live; owner merges PRs. UI revamp last. Batch compatible tasks into phase-based PRs to conserve Netlify deployments.
- Production CORS owner confirmed localhost:3000 and clann.netlify.app; preview does not automatically have access. Do not relax the allowlist for previews.
- Owner supplied operator Clann, Delhi, India, clann2005@gmail.com, no direct payments, all ages intended. Compliance including child-data requirements remains to be reviewed.
- No added paid services unless specifically agreed. No external tracking or session replay introduced.

## Next

See Phases.md and ROADMAP.md. Verify the currently published commits and owner-authenticated flows; review proposed SEO/performance PR, then final accessibility/content and release evidence. Child-data decision, strict CSP, dependency audit, automated backup evidence and final redesign remain outstanding. Update this log after each approved PR, merge, deployment and owner test; never invent completed status.
