# Working on this repo — for AI agents and future developers

Before making any change, verify the actual GitHub branch/tree and read these files in order:
1. PRD.md and ARCHITECTURE.md (product and technical system)
2. Rules.md (engineering boundaries and owner approval)
3. Phases.md, ROADMAP.md and Memory.md (status, evidence and plan)
4. SECURITY.md and PRODUCTION_VERIFICATION_CHECKLIST.md (risk and testing)
5. Design.md and DESIGN_SYSTEM.md for design context; UI revamp remains last.

memory/PRD.md and older reports are historical, not the current source of truth.

Read DESIGN_SYSTEM.md before any UI change. Never write hex colors, shadows, gradients or off-grid spacing in components. After a UI change run `npm run lint:design` from `frontend/` — it is the dependency-free guardrail that enforces those rules (R4/R6/R9) across `src/`, it also runs as part of `npm test`, and the only sanctioned exceptions are the reasoned entries in `frontend/design-system.allowlist.json`. Do not add an allowlist entry to make it pass; fix the code, or write down why the exception is genuinely sanctioned.

Do not duplicate logic that already exists in `frontend/src/lib/` (image handling, date formatting) — extend the existing utility instead of writing a parallel one.

Event images: always use `<EventImage>`. Never use stock photos or choose image URLs in components.

Do not assume a feature described in a past prompt or PR is actually live in production — verify against the current deployed app or the code itself, since drafted changes have previously gone unmerged without anyone noticing until much later.

After any change, update ROADMAP.md and Memory.md with evidence, pending risks, PR and deploy status. Never label a draft as live.
