# SEO, performance and accessibility readiness

PR #45 was merged and published; live sitemap, robots, privacy metadata and custom 404 were verified. No UI redesign or paid provider is included.

## Code changes

- One route metadata manifest drives build-generated static HTML shells and client navigation. Stable public routes have distinct title, description and production canonical; account, admin, search and internal style guide routes are noindex and omitted from the sitemap. Noindex is not access control; authorization remains mandatory.
- Build generates robots.txt and sitemap.xml using only stable public routes. It does not contact the production API. Individual event URLs remain discoverable through event listings and existing per-event metadata; a follow-up proposal adds a bounded dynamic sitemap (see final-readiness.md).
- Netlify routes known static pages explicitly and retains event edge handling before a genuine 404 fallback. A confirmed public API 404 produces 404/noindex; temporary errors retain generic metadata and are not cached. Existing edge URL validation remains in place. Edge HTML gets baseline security headers and stale entity headers are removed.
- Non-home routes load on demand; OAuth callback is still intercepted before routing. Footer images are lazy-loaded. Search requests are canceled on query change, and related-event failures no longer hide a successfully loaded event. Loading, retry and missing-event views use existing visual tokens. Search input and profile phone input have accessible names, search result count announced, related event title keyboard-linkable.

## Before approval

Run design lint, frontend tests, strict build, SEO and edge tests in isolation. Confirm the built output includes the expected HTML files, robots and sitemap. Compare actual GitHub diff; no live configuration change.

## After approved merge

Follow PRODUCTION_VERIFICATION_CHECKLIST.md. Use production direct URLs and refresh, including OAuth, admin, a real event and a known nonexistent event, HTTP response status and header checks; verify public metadata and sitemap, mobile/desktop keyboard and screen-reader behavior. Submit sitemap in Search Console only when verified, if owner has access. Search rankings and indexing are not guaranteed. Measure live Core Web Vitals; local bundle splitting is not proof of live performance.

## Remaining release risks

- Dynamic sitemap scaling beyond the 1,000 upcoming-ID cap and expired/event-specific indexing strategy, per-event structured data and accurate external poster dimensions/rights remain open. The brand logo is the existing static social image; no new artwork.
- Full mobile breakpoint, contrast, keyboard/screen-reader, image provenance, content accuracy, broken-link audit and live performance measurements remain open. Do not crawl arbitrary organizer URLs from production or replace user assets without approval.
- Legal signoff, under-18 safeguards, automated backup run proof, full dependency audit, strict CSP, durable rate limiting and operational monitoring remain tracked in their respective readiness documents.
