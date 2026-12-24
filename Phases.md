# CLANN — Delivery Phases

Current baseline: 24 December 2026. UI redesign is deliberately last.

| Phase | Scope | Status / exit criteria |
| --- | --- | --- |
| 0 | Repository and production audit | Complete initial inspection; refresh evidence after each release. |
| 1 | Documentation reconciliation | PR #42 merged; root context and release checklist present. |
| 2 | Auth, API, database and infrastructure security | Partial; PR #43 merged; adds middleware and input/session controls (ops/security-controls.md). Verify direct API authorization/ownership, mass assignment, sensitive-endpoint rate limits, token storage/rotation, input validation, dependency and history findings, security headers, storage and logging. Existing scoped Atlas users/network and encrypted backups are owner-confirmed. |
| 3 | Legal and privacy | Partial: PR #44 merged; adds draft policy pages and explicit ordinary UI notices, optional phone and default-off future reminder preferences. Child safeguards, formal business/grievance details, deployed checks, legal review, retention and rights workflows remain pending. No direct payments; refund policy scope must reflect actual behavior. No unsupported legal assurances. |
| 4 | Engineering and release guardrails | Partial. Offline workflow succeeded on PRs #43 and #44; verify, scan checks, branching/release verification and safe staging. Never attach live DB credentials to CI. |
| 5 | SEO, UX reliability and performance | Partial. PR #45 merged/live; adds route metadata, sitemap/robots, 404 responses, route splitting and search/detail async fixes; verify deployed routing, links, mobile, image weight and speed. |
| 6 | Accessibility and final production audit | Partial. Proposed final-readiness PR adds targeted semantic and reduced-motion fixes, bounded sitemap, image optimization, tests and release evidence. Keyboard/forms/contrast/alt text, content/image provenance, recovery and security recheck still need full signoff. Verify every checklist item with evidence; unresolved items explicitly accepted or blocked. |
| 7 | UI/UX redesign | Deferred until phases 1–6 are approved. Use the owner's approved Figma design, migrate tokens/component system and test all breakpoints. |

For each phase: inspect → propose → implement scoped PR → local verification → owner review/merge → verify published commits and smoke tests. Do not claim a task complete solely because a PR exists. See [ROADMAP.md](ROADMAP.md) and [PRODUCTION_VERIFICATION_CHECKLIST.md](PRODUCTION_VERIFICATION_CHECKLIST.md).
