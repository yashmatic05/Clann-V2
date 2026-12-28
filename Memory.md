# CLANN — Working Memory

Updated 24 December 2026. This is a concise progress log, not a place for secrets or raw user information. Keep evidence and unresolved checks explicit; read the actual repository before making changes.

## Baseline

- GitHub repository: yashmatic05/Clann-V2, production branch master.
- Verified starting commit for documentation: 4d1b8c9b70226cf2d23fd3010737f31780c99b43 (merged PR #41), 203 tracked files.
- Production frontend: https://clann.netlify.app; backend: https://clann-backend.onrender.com. Netlify and Render were confirmed live on that commit; Render health returned 200. Authenticated smoke tests after #41 are still pending.
- Stack: React 19, React Router 7, Tailwind/CRACO; FastAPI/Motor; MongoDB Atlas. See ARCHITECTURE.md.

## Verified milestones / owner confirmations

- PR #46 live on Netlify and Render at 9e43b63. Public sitemap matched the event feed. Signed-in saved events and admin views verified; owner confirmed the test event was removed from Saved Events. The proposed security update refreshes SheetJS, FastAPI and Starlette. Verify GitHub checks and both production deploys after owner approval; the first scheduled backup remains a separate check.
- 25 December 2026: P1a mobile light home header prepared locally from the PR #48 merge (`6289a03`) on branch `arena/995054f7-clann-v2`, batch not pushed. The five founder Figma SVGs were taken byte-identical from `founder/p1a-header-assets` at `7441ef0` and committed on their own (`6f1462b`) before any code. `MobileHomeHeader.jsx` + `.css` mount only inside `html.light` below 768px, where the legacy Navbar wrapper becomes `display:none` (so it leaves layout and the keyboard order); everywhere else the wrapper stays `display:contents` and the Navbar is unchanged. Logo, `/calendar` and `/profile` (`/auth` for guests) stay real links; the bell and the location pencil are LOCAL_ONLY prototypes that only…5236 tokens truncated…assed. The contrast exception for the fixed orange/white pairing is documented in DESIGN_SYSTEM.md. Nothing pushed.

### P1a — blocked checks to close before the batch PR

- Production build: not runnable in this sandbox. `xlsx` resolves to `cdn.sheetjs.com` and `@emergentbase/visual-edits` to `assets.emergent.sh`, and both hosts are unreachable, so `npm run build` stops at `Module not found: Can't resolve 'xlsx'`. Nothing in P1a caused it; re-run the strict build in a normal environment and treat it as unverified until then.
- Three test suites cannot run without `xlsx`: `src/pages/AdminPanel.test.js`, `src/components/admin/image-finder.test.js`, `src/components/admin/image-finder-flow.test.js`. The suites that do run pass fully: 414 tests at P1a, 427 with P1b's tests, 452 with P1c's (18 of 21 suites).
- Browser checks: no headless browser is available here, so these are unverified and must be done at batch review — 375x812 and 1280x800 in light and dark, the 430px reference width, theme isolation at 375 dark / 768 / 1280, real keyboard order (Logo, Calendar, Notifications, Profile, Edit location), the status announcement, and the five SVGs loading in a built page.
- P1b adds no new blockers, only the same two: `xlsx` still blocks the production build and those three suites, and there is still no browser, so every P1b pixel check is unverified and must be done at batch review — banner at x20/y149, 390x218.8125 with 28px corners at 430px, 335x187.9543 at 375px, the 32px gap below the header, the identical loading frame, and the unchanged legacy presentation at 375 dark / 768 / 1280 in both themes.
- P1c adds no new blockers of its own — the same missing `xlsx` blocks the build and those three suites, and there is still no browser. Unverified and to be checked in the eventual preview: the four tile labels fitting at 375px (especially "Conferences" at 22px and "Cultural" / "Events" at 24px in a 159.5px column), the 16px gutters and the 4px-grid tile heights, the 14px corners, focus visibility across both tile backgrounds, and title contrast over the artwork (the founder's samples put white on purple as low as 4.27:1 and white on orange at 2.84:1, which is why the purple tiles use 24px white and the orange tiles 22px dark ink).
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

- Owner approves all changes before they go live and merges PRs. Batch compatible tasks into phase-based PRs to conserve Netlify deployments. The mobile light revamp follows the approved Figma page and the staged plan in [Phases.md](Phases.md).

### Revamp Phase 1

PR #53 merged the Phase 0 checks into `revamp`. Phase 1 documents the Figma measurements, contrast findings and unresolved design decisions in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). The owner approved opening a draft PR, confirmed white CTA labels and icons, and left the footer swatch and typography questions open.

### Revamp Phase 2

PR #54 merged the Phase 1 docs into `revamp`. Phase 2 uses exact swatches from the owner's Color Guide PDF for 18 shared color roles below 768 px in light mode. The browser chrome follows the active canvas. Local Chrome verified the palette at 375 and 430 px, and the baseline colors at 768 and 1280 px in light mode and 375 px in dark mode. Design lint, the production build and all 585 frontend tests passed. The owner approved sending the changes as a draft PR. Footer orange and typography remain open.

### Revamp Phase 3

PR #55 merged Phase 2 into `revamp`. Phase 3 updates mobile light fonts and shared buttons, fields, chips and tabs, with a component preview at `/design-system`. The current navigation destinations, sign-in, registration and reminder flows are preserved. After the owner's compact navigation feedback, the mobile light bar compacts on scroll and uses 16 px icons with 8 px of vertical padding in each tab. Footer orange and the unresolved typography details remain open. Keep work local until the owner approves one combined draft PR for Phases 3–5.

All 585 frontend tests, design lint and the strict build passed. Chrome verified the controls and arrow-key tab selection at 375 and 430 px in light mode, the Home profile radius, and the existing typography outside mobile light mode. Local screenshots are ready for owner review.

Compact navigation follow-up: the compact mobile light bar shows centered 16 px icons and keeps the labels available to assistive technology. The full bar still displays the labels.

### Revamp Phase 4

The owner approved the Figma Saved card as the list variant. Ticket, wide and list share the CompactEventCard presentation. Home rails use ticket and wide, and Saved uses list in mobile light mode while preserving its removal confirmation. The component guide shows all three variants. Keep this work local for the combined Phases 3–5 PR.

Card follow-up: List reuses the Ticket bookmark artwork and button styling. All three titles use the same mobile type style. Wide keeps its own divider geometry and uses the Ticket stroke color from the Color Guide.

Mobile light cards now share the List date and calendar-icon styling. Ticket, Wide and List heights are 328, 312 and 284 px respectively, with width caps of 260, 357 and 171 px. Wide and List can fit narrower containers. List uses the Ticket's purple bookmark circle while keeping its saved-state semantics.

### Revamp Phase 5, Section 1

The mobile light bottom bar uses Home, Search and Saved as shown in Figma. Calendar remains in the Home header. The compact bar remains icon-only with accessible names. Section 2 awaits review of the local preview.

Home follow-up: omit the legacy mode and category controls from the mobile light Home layout. Explore tiles still load the selected category and scroll to the results. Selecting the active tile again restores all events.

### Revamp Phase 5, Section 2

The Featured banner follows the 390 × 218.8 px mobile light Figma frame at the 430 px reference width, with 20 px side gutters, a 32 px header gap and 28 px corners. Pagination appears on keyboard focus. The banner still uses qualified event posters and keeps its existing opening and swipe behavior. The local preview is for owner review before Section 3.

### Revamp Phase 5, Section 3

Explore uses the measured staggered Figma tile geometry, original art and 22 px labels. The mobile light WhatsApp card measures 390 × 68 px at the 430 px reference, and retains accurate preference-only copy and behavior. Chrome checked 375 and 430 px light, dark and desktop scope. The build, design check and 44 focused tests passed. Section 4 awaits preview review.

### Revamp Phase 5, Section 4

Mobile light Home follows the Figma event rail order: Discover near you, Registration closing soon, By Govt. of India, Workshops, and Cultural Events. Each populated rail uses the approved Ticket or Wide card and its existing View all destination. The previous stacked cards and extra rails remain outside this mobile light layout. Browse all events follows the rails. The approved fixed card heights take precedence over the older Figma specimen heights.

### Revamp Phase 5, Section 5

Mobile light Home aligns the organizer benefits text and icon spacing and adds the Figma inset below the footer skyline. The reviewed claims, organizer form route and footer destinations stay in place. Footer orange remains open. The local preview is for owner review before any push.

### Revamp Phase 5, Event Details header and poster

The mobile light Event Details page uses the Figma logo, Calendar and Profile header, a 390 × 246 px poster at the 430 px reference width, and the original Phosphor share artwork. The poster still uses EventImage. The existing Save and copy-ID controls sit immediately below the poster until the next section review. The registration flow and remaining sections are outside this pass.

Event Details title and schedule follow-up: use the developer measurement PDF as the reference for the mobile light Event Details page. The owner confirmed 48 px for both action buttons when that section is implemented. The CLANN ID and copy icon now sit above the poster without a separate label. The title, description, category, price, venue and schedule use real event data and the PDF ordering. Save stays below the poster until the action section is reviewed.

Event Details action follow-up: the CLANN ID starts 32 px below the top navigation. The mobile light poster no longer carries a separate save control. Save & Remind and Register Now use the existing save and registration actions in a 48 px button stack. The WhatsApp preference remains separate below the actions.

The full mobile light Event Details page reuses Home's WhatsApp panel with the existing event-specific preference, Ticket cards for related events, Browse all events, organizer entry and footer. Skills and audience show listing data when present. Footer orange remains open. The full-page preview is local for the combined Phases 3–5 PR.
- Production CORS owner confirmed localhost:3000 and clann.netlify.app; preview does not automatically have access. Do not relax the allowlist for previews.
- Owner supplied operator Clann, Delhi, India, clann2005@gmail.com, no direct payments, all ages intended. Compliance including child-data requirements remains to be reviewed.
- No added paid services unless specifically agreed. No external tracking or session replay introduced.

## Next

See Phases.md and ROADMAP.md. Verify the currently published commits and owner-authenticated flows; review proposed SEO/performance PR, then final accessibility/content and release evidence. Child-data decision, strict CSP, dependency audit, automated backup evidence and final redesign remain outstanding. Update this log after each approved PR, merge, deployment and owner test; never invent completed status.

## 25 December 2026 — PR #51 offline-check investigation

GitHub reports no merge conflicts for PR #51 (`codex/mobile-government-events`, head `e82f0b2`). Its offline run `51834936746` failed in Frontend verification at approximately 19:16 UTC; later steps were skipped. GitHub job metadata/annotations are accessible, but the Actions log-download hosts are blocked in this sandbox. Local reproduction found the Discover urgent-state test expected “Registration closes today” but received “1 Day Left”: its live IST deadline was already tomorrow relative to the UTC runner's local day. This depends on invocation time and runner timezone, not the new Home artwork.

Corrected only `DiscoverEventRail.test.js`: use a fixed local deadline, freeze the local clock in the three registration-state cases, restore timers in teardown, and remove the unused live-date import. This preserves the existing production helper and UI rather than changing date semantics to satisfy a flaky test. Code/test-verified locally: design guardrail passes; 22 runnable frontend suites/545 tests pass; 32 Discover tests pass in UTC and Asia/Kolkata; the three status cases pass in America/Los_Angeles too. A full Discover run in Los Angeles has a separate pre-existing date-only display fixture failure (31 passed/1 failed), not hidden by changing production behavior. Node/edge checks: 193 event-preview and 10 other tests pass.

Full locked install/build is not locally verified: `cdn.sheetjs.com` and `assets.emergent.sh` are blocked. An ignored temporary dependency tree uses the reachable locked registry packages, without SheetJS or visual-edits. Three spreadsheet suites cannot load; `CI=true` build stops at missing `xlsx`. Tracked package/lock files are unchanged. GitHub Actions full verification is pending. No production requests, merge, or deployment. This session must stay on `arena/9eb96e68-clann-v2`; PR #51 uses another head branch, so publish a fix PR targeting that head rather than pushing to it. Rollback: revert this test/documentation correction commit.

- GitHub workflow dispatch was attempted for the fix branch but the integration returned HTTP 403 (`Resource not accessible by integration`). The normal `pull_request` workflow only targets `master`, so a fix PR targeting PR #51's head will not itself run that workflow. Once the fix is integrated into #51, its normal PR workflow should run; full CI remains pending.

- Published fix PR #52: https://github.com/yashmatic05/Clann-V2/pull/52, targeting `codex/mobile-government-events` so it can update #51. Integration awaits owner approval; #51 has not been merged or deployed.

### Revamp Phase 5, My Events

Mobile light Saved follows Figma node 119:30314 on the final handoff page. It reuses the list ticket at 171 by 236 px at the reference viewport and uses saved event data for categories, title and CLANN ID search. It retains the existing removal confirmation and shared reminder, organizer and footer flows. The work stays local for batch review.

### Revamp Phase 5, Profile

Mobile light Profile uses Figma Profile Page Final (119:29098) and the Profile developer measurement board. Uses existing registered events, WhatsApp preference, organizer tracking with email verification, Browse all events and footer. Settings provides existing account controls, saved items, feedback and sign out. Verification, communities, saved addresses, connected apps and attendance use honest unavailable states. Keep local for batch review.

### Revamp Phase 5, Calendar

Mobile light /calendar uses Figma Calendar Expanded (Light), node 119:42733, as a panel on the existing page. Month navigation, registered events source, date toggle, overlap and Event Details links stay in use. The mobile light grid starts Monday and event rows show title, venue, date and times. Keep the Calendar changes local for batch review.

### Revamp Phase 5, Sign In and Sign Up

Mobile light /auth uses Figma Frame 22 (119:42809) with original flower and dot SVGs and a 2x skyline export. The existing tabs, individual acknowledgements and Google handoff remain. Email and phone display Coming soon. Apple remains deferred. Keep local for the combined PR.

Auth layout follow-up: the supplied sign in up screenshot sets the mobile entry layout. Use the inline sign-in switch, white email/phone row, purple Google button with a white mark, and original Figma artwork. Keep the required acknowledgement below the Google action, Apple deferred, and Google's own account chooser and consent flow.

### Revamp Phase 5, Complete Profile

Mobile light Complete Profile adapts Sign in 1–3 styling to the existing form and confirmation. It reuses the sign-in artwork and Clann wordmark with rounded light panels. Attendee and organizer fields, optional phone and preferences, privacy acknowledgement and redirects stay on the existing flow. Chrome verified both branches with local sample accounts. Keep local for the combined PR.

Complete Profile artwork correction: use the original orange CLANN mark from Figma Sign in 2, node 119:44673, in both the form and confirmation. The full wordmark is replaced in mobile light onboarding.

Complete Profile simplification: mobile light asks only for optional mobile number and city with the existing privacy acknowledgement. The existing account role, organizer details and WhatsApp preference carry forward without showing their controls. New attendee accounts continue through the existing confirmation to Home.

Organizer follow-up: mobile light Profile owns both the inline event submission and the Figma application status card. Status uses the submission ID with the signed-in email in the existing lookup. The mobile light /organizer URL redirects into Profile; desktop and dark retain their existing route. Verified sample create and status on Profile and the legacy mobile URL redirect.

### Revamp Phase 5, Privacy Policy and Terms

Mobile light Privacy Policy and Terms use the agreed CLANN typography, lavender contents panels and semantic link colors. The original policy copy, update date, email and About Clann link remain sourced from the existing legal content. Cookie and Payments pages keep their current presentation. Keep local for batch review.

### Revamp Phase 5, Not Found

Mobile light missing pages and missing events now share the orange CLANN mark, lavender message panel, orange Browse all events action with white text and arrow, existing skyline, and bottom navigation. Verified both error routes and the Browse all events destination locally. Keep for batch review.

### Combined mobile light revamp review

The owner approved one draft PR targeting revamp for Phases 3–5. The batch covers shared controls and event cards, Home, Search, Event Details, Saved, Profile and its Organizer flow, Calendar, sign-in, Complete Profile, Privacy Policy, Terms and Not Found. Admin, desktop and dark redesigns are outside the batch. Footer orange and the remaining typography questions are open. Release requires separate approval.
