# B06 Tenant Isolation

Organization is the tenant. Every recruitment query is scoped by
`organizationId` derived from the caller's active membership row — never
from a frontend-supplied role or an unverified organization claim.

- `requireOrgContext(orgId, userId)`: active membership required; non-member,
  suspended and removed members get `404 ORGANIZATION_NOT_FOUND` (existence
  is not leaked).
- Jobs are loaded with `{ id, organizationId }`; applications with
  `job.organizationId = ctx.organizationId`, `source = native`,
  `status != DRAFT`. Cross-organization candidates and drafts are 404.
- Owner/admin/recruiter: org-wide within granted permissions (recruiter
  team-management and confirm-hiring are limited — see permission matrix).
- Hiring manager / interviewer / viewer: additionally job-scoped via active
  `HiringTeamMember` rows (`requireJobScope`, `visibleJobIds`); interviewer
  also via interview participation or reviewer assignment.
- Removal deactivates hiring-team rows; suspension is reversible but blocks
  access immediately (membership lookup requires `active`).
- Platform-admin organization suspension: members read-only
  (`requireOrgWritable`), jobs hidden from public catalogue/company pages.
  Organization roles never grant platform/institution permissions.
- Documents: signed short-lived links only after
  `canViewApplicationDocuments`; org-side access is audit-logged; no
  permanent or cross-org URL exists.
- Audit/activity/analytics are org-scoped; manager activity/analytics are
  filtered to hiring-team jobs; viewer analytics aggregate-only.

Verified by integration tests: outsider 404, cross-org candidate isolation,
manager/viewer scope before team assignment, suspension/removal revocation,
platform suspension read-only + catalogue hiding.
