# CLANN — Current Roadmap

Updated 24 December 2026, based on actual master after PR #45. See Memory.md for chronological evidence and Phases.md for work order. Code present does not prove a live flow has been smoke-tested.

## Deployed and verified

- PR #40 live on Netlify: inherited Emergent runtime/PostHog tracking removed; Google authentication remains separate. Owner verified sign-in, save/unsave and admin access.
- PR #41 live on Netlify and Render, backend health 200. Crash reporting and safe error controls are code/test-verified; authenticated manual smoke tests and production report delivery are pending.
- Homepage catalogue loaded on last live browse check. Public user/event flows and admin CRUD, organizer submissions, tracker, image finder, calendar and profile are present in source. Re-verify each feature rather than relying on historical session reports.
- Image Finder pins validated public destinations; event preview checks private fixture disclosure. Owner-reported prior CodeQL findings closed; recheck current scans.
- Data backup: owner-confirmed encrypted archive download, matching digest and isolated restoration of six collections. Schedule installed. First successful automated run/retention and repeat-restore evidence pending.
- Scoped Atlas access and password rotation owner-confirmed. Documentation records prior confirmation, not a current independent grant audit.

## Pending / next

- PR #46 is live on Netlify and Render at 9e43b63. Public sitemap matched the event feed; signed-in saved events, admin event list and submissions view were checked. The dependency upgrade is pending review and deployment. Scheduled backup evidence, event corrections, full accessibility and privacy reviews remain open.

1. Documentation reconciliation — review this PR; verify actual source and deployments when merged.
2. Security: combined hardening PR #43 merged; GitHub offline workflow succeeded, live smoke tests pending; see SECURITY.md and ops/security-controls.md. Direct API authorization/ownership, sensitive endpoint throttling, admin token storage, headers/CSP, dependency provenance/current CVEs, secrets history and logging gaps. No broad CORS or network allowances.
3. Legal/privacy: PR #44 merged and offline workflow succeeded; adds policy pages, acknowledgment evidence, optional phone and preference-only reminders. No verified parental consent, named grievance officer/entity details, deletion/retention/transfer/processor workflow or legal signoff. Owner elected to leave all-age accounts unchanged; child-data launch gate remains unresolved. See ops/privacy-readiness.md.
4. CI/release: offline GitHub Actions workflow proposed in the combined security PR. Verify actual runs and branch policies; local tests are not proof of a clean runner install.
5. SEO/reliability/performance: PR #45 merged and Netlify published; adds route-specific metadata, public sitemap/robots, nonindexable account routes, 404 and route splitting; verify Netlify status codes, event discovery, mobile, async errors, links, images and speed. Crash reports are best-effort logs, not automatic notifications.
6. Accessibility/content audit and final gate. Proposed combined final-readiness PR adds dynamic event sitemap, stable canonical, semantic cards/labels, stale-filter/request handling and lossless image optimization. Live home sampled across five widths; content, contrast, screen-reader and all-route checks, dependency upgrades, owner release gates remain open. See ops/final-readiness.md. UI revamp last.

## Deliberately not built / decisions required

- Real transactional email and WhatsApp sending: preferences only; do not imply delivery or build providers without approval.
- Image upload, AI-generated posters or wider-web search/scraping: require product, cost, permissions/content rights and security review. Existing Image Finder is suggest-only and works with event registration pages.
- Direct payments/refunds or monetization: no direct payment integration today. Owner approval required before changing this.
- Future business direction under consideration: broader Delhi-only upskilling/creative event coverage, external registrations and possible organizer-paid featured placement after proven audience; no commitment. Verify rights, sourcing quality, moderation and economics before automated aggregation.
- Redesign: after non-UI readiness sign-off, use the approved Figma screen set. P0 (25 Dec 2026) adds only the scoped, opt-in mobile-light foundation in DESIGN_SYSTEM.md section P0 (tokens, self-hosted fonts, exact radii/spacing, guardrail checks); no page opts in, legacy tokens and navigation are unchanged, and the branch remains unpushed pending founder approval.
- Redesign P1a — mobile light home header and location strip, prepared locally on 25 December 2026 and not pushed. It replaces the visible home Navbar only inside `html.light` below 768px (new `MobileHomeHeader` component plus two LOCAL_ONLY prototype flags in `src/lib/prototype.js`); desktop, dark mode and every other route keep the current UI. Logo, calendar and profile stay real links; the notification bell and the location pencil only show a local coming-soon status. Local review only: no PR, merge or deploy, and P1b (featured banner) and P1c (Explore Your Clann tiles) are still to come in the same batch. Blocked checks — the sandbox production build (missing `xlsx` from an unreachable host), the three xlsx-dependent test suites, and every browser/viewport check — are recorded in Memory.md and must be closed before the batch PR.
- Redesign P1b — mobile light featured event banner, prepared locally on 25 December 2026 and not pushed. It re-scopes the existing Home banner only: a 20px inline inset, a 32px gap below the header, one clipped 2080/1167 frame (390x218.8125 at 430px, 335x187.9543 at 375px) with the measured 28px corner declared as a scoped `--clann-featured-radius`, in the loading state as well as the loaded one. The carousel, handlers, dots, eligibility rules and the existing poster element are untouched, and dark mode, desktop and every other HeroBanner caller keep the current presentation. No PR, merge or deploy; it shares the P1a blocked checks in Memory.md, and P1c follows it.
- Redesign P1c — "Explore your Clann" mobile light tile grid, prepared locally on 25 December 2026 and not pushed. A new section between the featured banner and the reminder (hidden outside `html.light` below 768px) shows four tiles on a two-column 4px grid: Workshops, Conferences and Hackathons reuse the existing chips' `setCategory` path and mappings, while Cultural Events is an honest local prototype that only shows "Cultural events are coming soon.". All nine founder PNGs are same-origin, decorative and unedited. No PR, merge or deploy: this completes the local P1a-P1c batch, which still needs the blocked build, the xlsx-dependent suites and every browser check closed in Memory.md before a founder-approved PR.
- Apple sign-in: deferred. Not implemented; do not claim that an Apple sign-in service works.

## Release discipline

Use the production verification checklist after each approved merge. Reconcile code, deployed commits, provider configuration and test evidence. Stale claims in historical changelogs/test reports are not current production facts.
