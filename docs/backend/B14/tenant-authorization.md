# Tenant Authorization

## Two systems, kept separate
- **Platform authorization (B10)**: `Permission` type, `requirePermission`, `withAdminActor`. Used in B14 only for the verification decision.
- **Institution authorization (B14)**: scoped matrix in `institutions/core.ts` (what a role may do at all) + `service.ts` (whether the actor's grant covers this department/program/cohort).

Neither system implies the other. An institution owner has no platform rights; a platform admin has no institution rights by virtue of platform role.

## Scope model
Grants (`InstitutionRoleAssignment`) are scoped `INSTITUTION` / `DEPARTMENT` / `PROGRAM` / `COHORT`. Cohort membership additionally grants its roster role inside that cohort. Per request, the handler resolves the target scope (institution, department, program, or cohort lineage) and checks for a covering grant whose role holds the required permission.

## Guard rules
- Cohort content reached via a non-cohort grant requires staff rank ≥ MENTOR, so STUDENT/OBSERVER institution grants never open other cohorts.
- `*.own` permissions (`grades.read.own`, `attendance.read.own`, `progress.read.own`, `completion.read.own`) require the actor's own record — another student's id is denied even inside the same cohort.
- Non-members: 404. Members, insufficient scope: 403 `PERMISSION_DENIED`.
- Member emails are exposed only with `institution.members.manage`.
- Role grants/modifications obey rank (`canGrantRole` / `canManageMemberRole`); final active owner is protected against demote/suspend/remove/revoke.
- DTO `permissions`/`myRole` fields are UI hints only; every endpoint re-checks.

## Audit
Authorization-relevant mutations (role assignments, member changes, verification, grade release/revision, exports, completion issue/revoke) are audited via the hash-chained log with `metadata.organizationId`. Grade points/feedback are never written to audit metadata.
