# Cohort State Machine

States: `DRAFT`, `OPEN_FOR_ENROLLMENT`, `ACTIVE`, `COMPLETED`, `ARCHIVED`, `CANCELLED` (`COHORT_STATUSES` / `COHORT_TRANSITIONS` in `core.ts`).

## Allowed transitions
- `DRAFT` → `OPEN_FOR_ENROLLMENT`, `ACTIVE`, `CANCELLED`, `ARCHIVED`
- `OPEN_FOR_ENROLLMENT` → `ACTIVE`, `DRAFT`, `CANCELLED`, `ARCHIVED`
- `ACTIVE` → `COMPLETED`, `CANCELLED`, `ARCHIVED`
- `COMPLETED` → `ARCHIVED`
- `CANCELLED` → `ARCHIVED`
- `ARCHIVED` → terminal

Anything else is rejected server-side (`canTransitionCohort`); the frontend must not offer invalid transitions, but the API is the enforcement point. Endpoints: `POST /institutions/:orgId/cohorts/:cohortId/transition`, `POST .../archive`.

## State-dependent rules
- **Students** may be added only in `OPEN_FOR_ENROLLMENT` or `ACTIVE` (`cohortAcceptsStudents`).
- **Staff** may also be added in `DRAFT` (`cohortAcceptsStaff`) so a cohort can be prepared before enrollment opens.
- Completion issuance is meaningful for `ACTIVE`/`COMPLETED` cohorts; eligibility reads real progress/grades/attendance regardless, but issuing against a draft/cancelled cohort is not a supported workflow.
- Archiving is the terminal housekeeping state: records (roster history, grades, attendance, completion) are retained and remain auditable; archive is not deletion.

## Rationale
The machine is deliberately small and one-way past `ACTIVE` (no `COMPLETED` → `ACTIVE` reopen): reopening a completed cohort would invalidate completion records issued against it. Corrections happen via new cohorts or completion revocation, not state rewinding.
