# Institution Architecture

## Core decision
An institution is **not a new tenant type**. It is an existing `Organization` (B05/B06) carrying capability flags (`capabilities`: `EMPLOYER`, `EDUCATIONAL_INSTITUTION`, `TRAINING_PROVIDER`, `RESEARCH_ORGANIZATION`) plus a 1:1 `InstitutionProfile`. One organization can therefore be both employer and educational institution without duplicate identity, membership, or billing-adjacent records.

## Components
- `InstitutionProfile` — institution type (`UNIVERSITY`, `COLLEGE`, `SCHOOL`, `TRAINING_PROVIDER`, `BOOTCAMP`, `OTHER`), settings JSON (grade-release policy, missing-grade policy, late default, attendance requirement, completion thresholds, small-group threshold; unknown keys rejected, defaults applied — see `core.ts` `DEFAULT_SETTINGS`), verification state.
- `OrganizationMember` — tenant membership truth (active/suspended/removed). Its `role` keeps B05/B06 vocabulary: owner→`owner`, admin→`admin`, everyone else→`member`.
- `InstitutionRoleAssignment` — scoped institution roles (INSTITUTION / DEPARTMENT / PROGRAM / COHORT).
- `CohortMembership` — cohort roster truth, also granting its role inside that cohort.
- Academic structure: `Department`, `AcademicProgram`, `AcademicTerm`, `Cohort`.
- Academic operations: `CohortCurriculum`, `AcademicAssignment`, `AssignmentSubmission(+Revision)`, `GradebookCategory`, `AcademicGrade`, `GradeRevision`, `AttendanceSession/Record`, `AcademicEvent`, `CohortAnnouncement`, `AcademicCompletionRecord`, `InstitutionResource`, `InstitutionVerificationRequest`.

## Creation
`POST /institutions` creates organization + profile + owner membership atomically; the creator becomes `INSTITUTION_OWNER`. `GET /users/me/institutions` lists the caller's institutions. Institution DTOs carry `myRole`, `myCohortRoles`, and `permissions` for UI shaping only — hiding UI is never authorization; every endpoint re-checks scope server-side.

## Boundaries
Platform (B10) and institution authorization are separate systems. Institution roles grant no platform permission; platform roles grant no institution permission. The single bridge is the platform verification decision. Recruitment roles are never clobbered by institution role sync (dual-capability orgs), and institution `member` sits outside `ORG_ROLES`, so students/staff gain no hiring access.
