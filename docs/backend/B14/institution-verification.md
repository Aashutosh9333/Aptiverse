# Institution Verification

## What verification means — and does not
Verification is a **platform trust decision** that the organization is who it claims to be, recorded via `InstitutionVerificationRequest`. It is explicitly **not accreditation**, not academic quality approval, and must never be presented as either in UI or marketing copy.

## Flow
1. Institution staff with `institution.verification.request` submit `POST /institutions/:orgId/verification-request`. Supporting documents are stored as references only — never fetched by the server (no SSRF surface from submitted URLs).
2. `GET /institutions/:orgId/verification` returns the institution's own request/status view.
3. A platform actor decides via `POST /admin/institutions/:orgId/verification-decision`, gated by the B10 platform permission `admin.organizations.verify` (via `withAdminActor`). This is the one explicit bridge between platform and institution authorization.

## Anti-self-verification
An institution can never verify itself: the decision endpoint requires a platform permission that no institution role grants, and self-verification by the requesting institution's own members is blocked. `INSTITUTION_OWNER` holds every `institution.*` permission and still cannot decide verification.

## Audit
Requests and decisions are written to the hash-chained audit log. Verification state changes are therefore attributable and tamper-evident, and visible in the tenant audit view scoped by `metadata.organizationId`.

## Honest limits
Verification checks are a platform-operator process; B14 provides the request/decision machinery and state, not an automated registry/KYC integration. No external registry lookup exists yet.
