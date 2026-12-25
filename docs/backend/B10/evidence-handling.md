# Evidence Handling

Server-side snapshots for user/job/org/resource/project/message excerpt/
portfolio: redacted, 50 KB cap, SHA-256 integrity hash, provenance
(actor, source type/id, captured-at), retention days (30–3650, default
730). Minimum-necessary: no unrestricted fetch, no public URLs.
Limitation: attachments are snapshot/metadata only until private upload
wiring lands; the UI says so. Evidence revocation
(`POST /admin/evidence/:id/revoke`) requires MFA + recent auth + reason.
