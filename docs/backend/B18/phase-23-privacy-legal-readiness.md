# B18 Phase 23 — Privacy & Legal Readiness

## Verdict
**NOT legally compliant by claim — readiness inventory only.** Policies
in the product are unreviewed drafts (B11). A qualified lawyer/DPDP
review is required before real-user launch; nothing here is legal advice.

## What the product already does (engineering facts)
- Data export + account deletion with grace period (B08), privacy/
  security settings, session management, audit logs (B10), consent-ish
  policy pages (B11 drafts), private-by-default files, redacted logs,
  no sale-of-data features, AI/execution gated off (no third-party AI
  processing of user content today).
- Sub-processors if/when provisioned: hosting, Neon (DB), R2/S3
  (files), Resend (email), Google/GitHub (OAuth), research APIs
  (Crossref/OpenAlex/arXiv/Semantic Scholar — server-side queries).

## DPDP Act 2023 (India) readiness checklist — review needed
- [ ] Privacy notice in clear language (+ regional language plan),
      purpose limitation mapped per data category.
- [ ] Consent capture/refresh + withdrawal flows; children's data
      position (platform targets learners — age gate decision needed).
- [ ] Data-principal rights: access, correction, erasure, grievance
      officer contact + response SLA (export/deletion exist; process
      and timelines do not).
- [ ] Breach notification procedure (Data Protection Board + affected
      users) with named owner — see phase-24 runbook skeleton.
- [ ] Retention schedule per table (logs, exports, attachments,
      deleted accounts, backups) enforced by worker jobs.
- [ ] Processor contracts/DPAs with each sub-processor; cross-border
      transfer position for chosen regions.
- [ ] Security safeguards evidence: encryption in transit/at rest
      (host-dependent), access control, audit — document, don't assert.

## Other launch legal items
Terms of service, community/content moderation policy + takedown
process, IP/licensing of provided learning resources (free resources vs
proprietary code — keep the boundary explicit), contributor licence
terms, refund/payment terms if monetised (no payments today), cookie
notice if analytics added, accessibility statement. All drafts need
professional review; do not publish compliance claims before it.
