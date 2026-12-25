# Academic Hierarchy

## Structure
`Institution (Organization + InstitutionProfile)` → `Department` → `AcademicProgram` → `Cohort`, with `AcademicTerm` as the time axis cohorts/programs sit in. All structure rows belong to exactly one institution; codes used by bulk enrollment resolve within the tenant.

## Endpoints
CRUD under `/institutions/:orgId/departments`, `/programs`, `/terms` (list/create/get/update; `DELETE` archives rather than hard-deleting, preserving historical references from cohorts, role scopes, and records). Cohorts: `GET/POST /institutions/:orgId/cohorts`, `GET/PATCH .../cohorts/:cohortId`, `POST .../transition`, `POST .../archive`, plus compat `GET /cohorts/:cohortId`.

## Permissions
Structure management is split: `institution.departments.manage`, `programs.manage`, `terms.manage`, `cohorts.manage`, `cohorts.members.manage`, `cohorts.read`. In practice: director manages all structure; department head manages programs/cohorts (not departments/terms); program coordinator manages cohorts; instructor manages cohort members/curriculum but not structure creation. Scoped grants (DEPARTMENT/PROGRAM/COHORT) limit *where* a permission applies — a department head's cohort management covers their department's cohorts, not the whole institution.

## Roster
`GET/POST/PATCH/DELETE /cohorts/:cohortId/members`. Capacity is enforced inside the transaction (no oversell race). Transfer uses `transferToCohortId`; withdraw/complete are status changes; history rows are kept (`CohortMembership`), never deleted, so grades/attendance/completion lineage survives roster changes. Roster additions obey cohort state (students only in `OPEN_FOR_ENROLLMENT`/`ACTIVE`; staff also in `DRAFT` — see `cohort-state-machine.md`).
