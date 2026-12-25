# Institution Role Matrix

11 roles, ranked for escalation (`ROLE_RANK` in `core.ts`): `INSTITUTION_OWNER` 100, `INSTITUTION_ADMIN` 90, `ACADEMIC_DIRECTOR` 80, `DEPARTMENT_HEAD` 70, `PROGRAM_COORDINATOR` 60, `INSTRUCTOR` 50, `RESEARCH_COORDINATOR` 45, `TEACHING_ASSISTANT` 40, `MENTOR` 30, `STUDENT` 10, `OBSERVER` 5.

> Count note: `core.ts` defines **43** `institution.*` permissions at doc time; the builder summary said 41. The code is authoritative; the discrepancy is flagged in `completion-report.md` for reconciliation. `GET /institutions/:orgId/roles` returns the live matrix.

## Who holds what (summary; code is authoritative)
- **OWNER / ADMIN**: all permissions, including `institution.update`, `settings.manage`, `verification.request`, `roles.manage`, `audit.read`, `research.read`.
- **ACADEMIC_DIRECTOR**: members read, invitations, structure (departments/programs/terms), cohorts, curriculum, assignments, submissions read, grades read/write/release, attendance read/write, calendar/announcements/discussions, resources, progress, analytics, reports export, completion issue, messaging manage. No institution update/settings/roles/audit.
- **DEPARTMENT_HEAD**: as director minus terms/departments management.
- **PROGRAM_COORDINATOR**: invitations, cohorts, curriculum, assignments manage, submissions/grades/attendance **read only** (no grade write/release, no attendance write), calendar/announcements, analytics, reports. No completion issue.
- **INSTRUCTOR**: cohort members, curriculum, assignments, submissions read, grades read/write/release, attendance read/write, calendar/announcements manage, discussions, resources, progress, analytics, messaging. No invitations, no reports export, no completion issue.
- **TEACHING_ASSISTANT**: assignments/submissions read, grades read/write (no release), attendance read/write, progress read, discussions post.
- **MENTOR**: read-oriented — assignments/calendar/announcements/resources/progress read, discussions post. No grades or attendance access.
- **RESEARCH_COORDINATOR**: resources manage + `institution.research.read` (surface gated until B13), discussions post, basic reads.
- **STUDENT**: assignments read, `submissions.submit`, `grades.read.own`, `attendance.read.own`, `progress.read.own`, `completion.read.own`, calendar/announcements/discussions/resources read (+post).
- **OBSERVER**: read-only subset; no discussion posting, no own-record academic permissions.

## Escalation rules
An actor may grant only roles strictly below their own rank; `INSTITUTION_OWNER` may grant any role including owner (ownership sharing/transfer). The same rank rule governs modifying members. The final active owner cannot be demoted, suspended, removed, or revoked.
