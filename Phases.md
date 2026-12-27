# CLANN — Delivery Phases

## Mobile light revamp

The owner approved the revamp in stages. Work from `revamp` and use the Figma references in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Each approved section replaces its previous mobile light visuals and keeps its working behavior. Submit local previews for review and group compatible changes into draft PRs when the owner approves pushing.

| Phase | Scope | Status or exit criteria |
| --- | --- | --- |
| 0 | Capture pre-revamp baseline and add GitHub checks for `revamp` | PR #53 merged into `revamp`. Baseline build, design scan and 584 frontend tests passed. 36 fixture screenshots captured. `pre-revamp` exists locally and GitHub publication is pending. |
| 1 | Reconcile the design and workflow documents | PR #54 merged into `revamp`. Verified Figma values and open decisions are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). |
| 2 | Align mobile light color roles | Draft PR based on the owner's Color Guide PDF. Browser color checks, frontend tests, design lint and build passed. Awaiting owner review. |
| 3 | Align typography and shared controls | Reuse the self-hosted fonts and update shared button, input, chip, tab and radius rules. Verify the component preview. |
| 4 | Consolidate event cards | Share working card logic across ticket, wide and list variants. Verify the card in each existing consumer and obtain the list/grid reference. |
| 5 | Update screens | Review Home, Events, Event Detail, Search, Saved, Profile, Calendar, Auth and Complete Profile, Organizer, legal and Not Found, then Admin. Confirm missing frames as each screen approaches. |
| 6 | Clean up and verify release | Review the unused-file list with the owner before deletion. Test and capture final evidence before a separately approved release. |

Dark and desktop redesigns await owner-provided references. Open production readiness items still follow the release checklist below.

## Production readiness history

| Phase | Scope | Status / exit criteria |
| --- | --- | --- |
| 0 | Repository and production audit | Complete initial inspection; refresh evidence after each release. |
| 1 | Documentation reconciliation | PR #42 merged; root context and release checklist present. |
| 2 | Auth, API, database and infrastructure security | Partial; PR #43 merged; adds middleware and input/session controls (ops/security-controls.md). Verify direct API authorization/ownership, mass assignment, sensitive-endpoint rate limits, token storage/rotation, input validation, dependency and history findings, security headers, storage and logging. Existing scoped Atlas users/network and encrypted backups are owner-confirmed. |
| 3 | Legal and privacy | Partial: PR #44 merged; adds draft policy pages and explicit ordinary UI notices, optional phone and default-off future reminder preferences. Child safeguards, formal business/grievance details, deployed checks, legal review, retention and rights workflows remain pending. No direct payments; refund policy scope must reflect actual behavior. No unsupported legal assurances. |
| 4 | Engineering and release guardrails | Partial. Offline workflow succeeded on PRs #43 and #44; verify, scan checks, branching/release verification and safe staging. Never attach live DB credentials to CI. |
| 5 | SEO, UX reliability and performance | Partial. PR #45 merged/live; adds route metadata, sitemap/robots, 404 responses, route splitting and search/detail async fixes; verify deployed routing, links, mobile, image weight and speed. |
| 6 | Accessibility and final production audit | Partial. Proposed final-readiness PR adds targeted semantic and reduced-motion fixes, bounded sitemap, image optimization, tests and release evidence. Keyboard/forms/contrast/alt text, content/image provenance, recovery and security recheck still need full signoff. Verify every checklist item with evidence; unresolved items explicitly accepted or blocked. |

For each phase: inspect → propose → implement scoped PR → local verification → owner review/merge → verify published commits and smoke tests. Do not claim a task complete solely because a PR exists. See [ROADMAP.md](ROADMAP.md) and [PRODUCTION_VERIFICATION_CHECKLIST.md](PRODUCTION_VERIFICATION_CHECKLIST.md).
