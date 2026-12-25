# Multi-Tenant Architecture

## Tenancy model
Single database, shared schema, row-level tenancy keyed by organization. Every B14 handler first loads an institution context (active `OrganizationMember` + `InstitutionProfile` for `:orgId`, or resolves the owning institution from a cohort/assignment/submission id) and then checks a scoped `institution.*` permission. There is no tenant data access path that skips this context load.

## Isolation rules
- **Non-members get 404**, indistinguishable from a non-existent institution/cohort — existence is not leaked across tenants.
- **Members with insufficient scope get 403** `PERMISSION_DENIED`.
- Students only ever see cohorts they belong to; a STUDENT/OBSERVER institution-scope grant never opens another cohort (cohort content via a non-cohort grant requires staff rank ≥ MENTOR).
- Cross-tenant references are rejected by construction: departments, programs, terms, cohorts, categories, and codes (bulk enrollment) are always resolved inside the caller's tenant rows.
- Cohort discussions (`DiscussionThread.cohortId`) are excluded from every public/community/search surface (`cohortId IS NULL` filters), so tenant-private content cannot surface globally.
- Tenant audit rides the hash-chained platform `AdminAuditLog` with `metadata.organizationId`; the tenant audit view scopes by that JSON path, so one tenant cannot read another's audit trail.

## Shared vs tenant-owned
Shared platform data (users, catalogue learning paths/courses/topics/resources, community, messaging) is referenced, never copied per tenant. `CohortCurriculum` references catalogue items by `kind + refId` with a title snapshot; `InstitutionResource` is a shelf join to `Resource`. Tenant-owned rows (rosters, grades, attendance, submissions, completion) always carry their institution/cohort lineage.

## Limits
Single-instance deployment assumption; no tenant-level sharding, quotas, or per-tenant encryption. Rate limiting reuses platform middleware. These are documented limitations, not hidden ones — see `security-and-performance.md`.
