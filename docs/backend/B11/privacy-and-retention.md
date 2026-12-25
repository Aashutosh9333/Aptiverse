# Privacy and Retention

- Tickets/notes/attachments private to requester + scoped staff;
  non-owner access is indistinguishable from missing (404).
- Guest tokens hashed, 30-day expiry; feedback guest keys are random
  client-held tokens (hashed), no fingerprinting.
- Article views aggregate-only; no per-user/IP tracking.
- Cookie choices: only necessary session cookie implemented; optional
  categories default off, changeable, persisted per account (guests:
  device-local). No nonessential trackers load pre-consent (none exist).
- B08 export/deletion covers account data; ticket/policy-acceptance
  retention follows the operator's legally reviewed retention schedule
  (not yet approved — see legal-review-status.md). Acceptance records
  are append-only while retained.
- No unrelated data collection: browser/OS/page fields are explicit
  form inputs on bug/feature tickets only.
