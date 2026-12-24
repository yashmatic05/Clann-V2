# CLANN — Product Requirements Document

Status: current product baseline, 24 December 2026. See [Phases](Phases.md) for future work, [Roadmap](ROADMAP.md) for evidence and [historical changelog](memory/PRD.md) for earlier iterations. A feature described here as planned is not a shipped feature.

## Purpose

Help students, early-career professionals, creatives and curious people discover relevant upskilling and creative events in Delhi. Make event discovery, filtering, saving and external registration straightforward. CLANN curates listings; it does not currently sell tickets or collect direct payments.

## Audiences and jobs

- Attendees: discover events, compare date/location/mode/price, sign in, save events, track registration intentions and view a calendar.
- Organizers: submit an event for human review and track its status. Submission is not automatic publication.
- Administrator: manage and review event listings, imports, categories, submissions and feedback. Admin credentials and permissions are separate from attendee authentication.

## Current scope

- Browse, search, filter, event detail, save/unsave, registration tracking, calendar and profile.
- Google sign-in through Emergent and profile information/preferences. Owner approved optional mobile number and explicit default-off WhatsApp preference for new accounts in the privacy PR. No actual WhatsApp delivery.
- Human-curated organizer submissions, approval/rejection/notes, admin management and spreadsheet import/export.
- Event poster URLs and suggest-only Image Finder. No automatic stock imagery or image uploads.
- WhatsApp reminder preferences only; no outbound WhatsApp messages or transactional email are implemented.
- External registration links; payment, attendance and confirmation are controlled by the event organizer. CLANN does not verify a registration completion merely because its link was opened.

Owner-confirmed operator: Clann, Delhi, India; contact: clann2005@gmail.com; accounts are intended to be open to all ages. These are owner-provided business requirements, not a finding of legal compliance. Owner explicitly chose to defer the child-consent/launch decision while keeping existing all-age accounts. Child-data safeguards and applicable legal requirements remain an unresolved launch risk.

## Quality and release requirements

- Preserve authentication and all existing data and event management flows.
- Server-enforced authorization, least-privilege DB access, bounded inputs and abuse controls.
- Privacy-by-design: minimal data, clear notices, no unnecessary third-party trackers.
- Accessible, responsive experience; reliable recovery and tests; honest event content.
- No live changes without the owner's approval. No new paid services without approval.
- Visual redesign is deferred until the non-UI production-readiness phases are complete.

## Success measures (proposed, not currently measured)

Event discovery usefulness, successful search and event detail visits, returning visitors, save/registration-link actions, organizer submission review time, crash and API error trends, accessibility and release regression results. Implement privacy-reviewed measurement only after approval. Do not report these metrics as measured until instrumentation and consent requirements are verified.

## Not decided

Broader event aggregation, scraping, monetization, transactional notifications, new UI, and integrations beyond the current stack need product, privacy, security and cost review.
