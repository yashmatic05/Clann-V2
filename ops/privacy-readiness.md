# CLANN privacy and legal readiness

Reviewed 24 December 2026, against the merged GitHub master c4257a8edb19566e60fdf64439622b66cb07459c (PR #43). GitHub offline verification succeeded for PR #43. This document is an engineering review and release checklist, not legal advice or a compliance certification.

## Owner decisions

- Operator/contact for now: Clann, Delhi, India, clann2005@gmail.com. Registered entity, full business address and named grievance officer are not confirmed; do not invent details. Confirm applicable disclosure duties and appoint an appropriate contact before a formal launch.
- All ages remain allowed, including accounts. Owner explicitly elected to defer the child-consent/launch decision. No age gate, collection of DOB or identity documents, nor parental verification is introduced. This is an unresolved high-priority compliance decision, not a green status.
- No direct ticket payments/refunds. Optional mobile number, WhatsApp preferences default off for new accounts; no WhatsApp delivery. Preserve existing values and never treat older default-on preferences as proof of consent for future message sending.

## Data inventory and integration review

| Flow | Data and purpose | Risk / control |
| --- | --- | --- |
| Google via Emergent | ID/email/name/photo, session credential; login/account | Third-party processing; exact contractual roles and transfers not reviewed. Session up to 7 days. |
| Profile | city, role, optional number, optional organizer info, preferences | Optional phone and default-off preference; new explicit UI acknowledgment. Do not collect new identity data for age verification without approved design. |
| Bookmarks/register/calendar | user/event IDs and activity timestamps | Store only for convenience, no verified external registration or payment. |
| Organizer form | name, email, optional phone, event fields, notes, status | Public listing vs private review; explicit acknowledgment, no persistent organizer contact in browser; prefer POST status lookup. Legacy GET retained for staggered deployment/rollback and may expose email in access logs. Remove after old clients retired. |
| Feedback | user ID/name/email, rating/text | Authenticated form; explicit acknowledgment. Review whether duplicated name/email are needed. |
| Reminder preferences | global and per-event settings, legacy phone reminder records | No message delivery; copy corrected. Re-confirm opt-in and verified recipient before activating delivery. |
| Hosting/database/backup | Netlify, Render, Atlas, Google Drive encrypted backup | Review log retention/access, region and vendor terms/processor obligations; backup retention not verified. No deletion or provider-setting changes. |
| Browser storage | session cookie; theme/local and preview/session; admin token/email; temporary notice marker | No app advertising or behavioral analytics code found after prior cleanup; third-party logs/auth/image hosts and Fontshare are separate. Remove legacy organizer localStorage record on page visit. A cookie banner for non-essential tracking is not added because no such tracker is identified; reassess if tracking or international targeting expands. |

The policy pages are source-backed drafts for owner review: /privacy, /terms, /cookies, /refunds. A checkbox is required by the ordinary UI before account sign-in, profile completion, submission or feedback. When a matching notice version reaches the backend, a server timestamp is stored against that operation/record. During independently deployed frontend/backend compatibility, legacy API clients may omit the version; omitted data is not fabricated as consent. This is not a verified age/parent-consent mechanism or blanket legal consent. After deployment and old client retirement, separately review server-side acknowledgment enforcement and version migration. No new data collection except the version/timestamp evidence and temporary marker.

## Indian legal review / decisions not settled

- Digital Personal Data Protection Act 2023, section 9 defines child protections, including verifiable guardian/parent consent and restrictions on detrimental processing, child tracking and targeted ads. Definition of child is under 18. Rules 2025 include age/guardian verification and notice provisions; the notified 18-month phase from 13 November 2025 puts core duties, including section 9, on the notified May 2027 schedule. Recheck commencement and exemptions before launch; no exemption established for Clann.
- IT Act section 43A and 2011 SPDI Rules privacy notice/security/grievance requirements need applicability review during the transition. Public support email alone is not confirmation of the required named grievance officer or entity/address details.
- Consumer Protection Act / E-Commerce Rules applicability requires legal classification; no direct payment is not an automatic exemption. Keep event/payment claims accurate, honor applicable rights, publish support and clarify third-party payment/refund responsibility. Review intellectual property and organizer licensing; report mechanism is public email, not a completed rights-verification workflow.
- Verify provider agreements and technical behavior, international data transfers, notice language availability, consent withdrawal, access/correction/deletion and complaint handling, incident reporting, retention and encrypted backup expiry. No guarantees of legal compliance. Obtain qualified Indian legal review before representing the platform as compliant or opening paid/child-directed services.

Primary references:
- DPDP Act: https://www.indiacode.nic.in/handle/123456789/22037
- Commencement notification: https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf
- DPDP Rules 2025: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
- IT Act: https://www.meity.gov.in/static/uploads/2024/02/ITAct_0-1.pdf
- Government clarification of 2011 Rules: https://www.pib.gov.in/newsite/erelcontent.aspx?lang=2&reg=48&relid=74990
- Consumer Protection E-Commerce Rules: https://consumeraffairs.nic.in/sites/default/files/E%20commerce%20rules_0.pdf

## Privacy request and recovery plan (proposed manual process)

1. Owner monitors the public privacy mailbox and records request category, date, safe case ID, status and applicable deadline privately. Do not copy the user's data into public GitHub/AI/chat logs. Do not request credentials, tokens, government ID scans or payment details over email.
2. Verify requester control of their account/contact with a proportionate process before disclosing or changing records. For guardians, obtain legal advice on a safe verification process; no self-attestation claimed as verifiable consent.
3. Locate records using server-controlled user ID or verified organizer identity; check users, sessions, saves, registrations, preferences/reminders, feedback, organizer submissions and operational logs/backups. Verify applicable retention/legal hold and plan responsive export/correction/erasure. Owner approves real data changes; test on disposable data.
4. Account deletion, automated privacy request handling and timed purge are not implemented. Determine retention periods per collection, vendor log policy and encrypted backup rotation. Do not promise immediate permanent erasure from every backup. Document deletion replay after restore; avoid reintroducing deleted data. Confirm outcome/request status securely.
5. Escalate suspected breaches promptly and follow applicable notification obligations with qualified support. Check provider logs, containment and encrypted recovery; no live destructive drills.

## Release verification

After owner approval and merge, verify actual Netlify/Render deployed commits and public legal links in light/dark/mobile, Google OAuth login/return, optional phone profile and opt-in default, save/unsave/logout and admin read views. Test organizer/feedback acknowledgments and status POST using disposable data only. Check browser storage and API access log behavior with nonpersonal fixtures. Because Netlify and Render deploy separately, wait for both deploys before testing the optional-phone flow. Existing API clients are compatible; frontend status lookup falls back to legacy GET only on 405. No age-policy change, no data migration, no paid providers, no UI redesign.
