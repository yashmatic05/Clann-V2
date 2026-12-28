# Working on this repo — for AI agents and future developers

Before making any change, verify the actual GitHub branch/tree and read these files in order:
1. PRD.md and ARCHITECTURE.md (product and technical system)
2. Rules.md (engineering boundaries and owner approval)
3. Phases.md, ROADMAP.md and Memory.md (status, evidence and plan)
4. SECURITY.md and PRODUCTION_VERIFICATION_CHECKLIST.md (risk and testing)
5. Design.md and DESIGN_SYSTEM.md for the approved mobile light revamp and its Figma references.

memory/PRD.md and older reports are historical, not the current source of truth.

Read DESIGN_SYSTEM.md before any UI change. On the `revamp` branch, use the exact Figma section to replace the previous mobile light visual treatment. Preserve working behavior and obtain the owner's approval for the scope before editing, and before deleting unused files. Bring unresolved Figma values to the owner. Desktop and dark mode require their own design references.

Use semantic tokens for color, radius and typography. Keep artwork effects in the approved assets and use the documented spacing scale. After a UI change run `npm run lint:design` from `frontend/`. This dependency-free guardrail also runs as part of `npm test`. `frontend/design-system.allowlist.json` records narrowly scoped exceptions with reasons. Fix violations in the code or document the specific reason for an approved exception.

Do not duplicate logic that already exists in `frontend/src/lib/` (image handling, date formatting) — extend the existing utility instead of writing a parallel one.

Event images: always use `<EventImage>`. Never use stock photos or choose image URLs in components.

Do not assume a feature described in a past prompt or PR is actually live in production — verify against the current deployed app or the code itself, since drafted changes have previously gone unmerged without anyone noticing until much later.

After any change, update ROADMAP.md and Memory.md with evidence, pending risks, PR and deploy status. Never label a draft as live.
