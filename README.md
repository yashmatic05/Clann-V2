# CLANN

CLANN is a curated Delhi event-discovery web app. Live frontend: https://clann.netlify.app. Backend: https://clann-backend.onrender.com.

## Start here

- [PRD](PRD.md) — product scope and requirements
- [Architecture](ARCHITECTURE.md) — technical system
- [Rules](Rules.md) and [AGENTS](AGENTS.md) — engineering and AI guardrails
- [Phases](Phases.md), [Roadmap](ROADMAP.md) and [Memory](Memory.md) — plan, status, evidence
- [Design](Design.md), [Design system](DESIGN_SYSTEM.md)
- [Security](SECURITY.md), [release checklist](PRODUCTION_VERIFICATION_CHECKLIST.md)
- [Backup runbook](ops/drive-backup/README.md), [reliability operations](ops/reliability.md)

## Development

Use a disposable development database and the environment names in backend/.env.example. Set private values locally outside Git; no production secrets or database in tests. Use the locked frontend Yarn dependencies and backend requirements in separate environments.

Frontend (from frontend/): yarn install --frozen-lockfile, yarn start; yarn lint:design, yarn test:ci; run yarn build with CI=true for strict verification. The backend is FastAPI (server:app) on port 8000 in local development; configure REACT_APP_BACKEND_URL for the frontend. Never expose a local dev server publicly or relax production CORS to debug locally.

Offline tests include backend health, image finder, IST expiry, backup and reliability suites (see release checklist); some older integration tests use network/DB fixtures and must not run against production. Node tests: node tests/event-preview.test.mjs and node --test tests/drive-backup.test.cjs from repository root.

Deployments are owner-approved GitHub PR merges; do not assume a local file or unmerged draft is live.
