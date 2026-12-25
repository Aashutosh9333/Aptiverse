# Security and Performance

## Security controls in B14
- Session-cookie auth (`requireAuth`) on all 108 operations; per-handler institution-context load + scoped permission check; non-member 404 / insufficient-scope 403.
- Rank-checked role grants and member management; final active owner protected; platform/institution authorization separation; self-verification blocked.
- Invitation tokens hashed at rest, expiring, single-use, recipient-bound; resend revokes prior token; link returned once; no accounts/passwords created by invites or bulk enrollment.
- Grade confidentiality (released-only), content-minimal notifications, audit metadata free of points/feedback, exports permission-gated + audited, member emails gated.
- DB-level invariants: append-only revision triggers, grade-points check constraint, unique constraints that actually enforce (scopeId/cohortKey pattern), capacity enforced transactionally.
- Verification documents never fetched (no SSRF); route schemas reject unknown settings keys and over-precision points; platform rate limiting (`createRateLimiter`/`sensitiveRateLimit`) applies to sensitive routes.

## Performance posture
Pure calculation cores (gradebook, attendance, CSV, ICS) are O(cells/records/rows) with no per-row queries; list endpoints paginate; analytics aggregate recorded rows at read time (no materialized rollups yet — acceptable at current scale, revisit before large institutions). No caching layer is claimed.

## Honest limitations
Local-filesystem storage, no background worker, no email/OAuth configuration, single-instance assumption, not production-deployed. No virus scanning/plagiarism/code execution. Full regression deferred to B18. These bound what may be claimed externally: B14 is a verified build, not a production service.
