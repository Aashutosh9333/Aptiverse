# B05 API Reference

58 operations / 48 paths added (OpenAPI 158→206 paths, 191→249 ops).
Full table: `docs/api/api-reference.md` §B05; spec:
`docs/api/openapi.yaml` tag `Jobs`; contracts:
`packages/api-contracts` B05 route builders + ENDPOINTS.
Groups: organizations/companies/verification, job management/
publication/screening, catalogue/categories/filters/recommended/
related/match/skill-gaps/details, saved jobs, job alerts, drafts,
documents + signed download, submit/direct-apply, my applications/
summary/analytics/timeline/withdraw, external tracking, interviews,
application options, org transition/interview foundation.
Errors: stable codes (JOB_NOT_ACCEPTING, DUPLICATE_APPLICATION,
CONSENT_REQUIRED, SCREENING_*, VERSION_CONFLICT,
CANDIDATE_TRANSITION_FORBIDDEN, DOCUMENT_* …) in the B00 envelope.

> **B06 update:** 74 recruitment/ATS operations added (invitations,
> pipeline, evaluations, interviews/feedback, offers, analytics, audit,
> candidate offers/information requests). See
> `docs/backend/B06/api-reference.md` and `docs/api/openapi.yaml`
> (265 paths / 323 operations).
