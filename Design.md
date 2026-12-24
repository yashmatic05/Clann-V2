# CLANN — Design Context

This document maps current production design to its canonical technical rules. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) is the source of truth for current tokens and component use; do not duplicate token values here.

- Current frontend theme: token-based light/dark modes, Satoshi typography, orange CTA, purple brand accents, light cream and dark near-black canvas. Actual variables live in frontend/src/index.css and frontend/tailwind.config.js.
- Current implementation: React components, Tailwind utilities, shared shadcn/Radix primitives, lucide-react icons. Use existing icon and button components for maintenance; no new icon package or re-theme during hardening.
- Event cards use EventImage and the real event poster URL or a neutral category fallback. Never substitute stock imagery.
- Existing theme behavior, keyboard focus, contrast rules, type scales, responsive grid spacing and design guardrail must be preserved.
- Figma exploration and new design directions are not yet deployed. Do not treat draft Figma colors, icons, navigation or screen concepts as current production. When the owner explicitly approves the UI phase, document the approved Figma version and update the canonical system collaboratively.
- For any approved UI change run the design lint and test keyboard, responsive and both theme states. Crash fallback is the only newly added error-only surface in PR #41.
