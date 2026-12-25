# Grading Engine

## Grade lifecycle
`AcademicGrade` statuses: `UNGRADED`, `MISSING`, `SUBMITTED`, `EXCUSED`, `GRADED`, `RELEASED`. Points exist exactly for `GRADED`/`RELEASED` (DB check constraint) — an ungraded cell has no points value at all, so it can never be misread as zero.

## Endpoints
- `PUT /academic-submissions/:id/grade` — grade/re-grade a submission (`institution.grades.write`; director, department head, instructor, teaching assistant).
- `POST /academic-grades/:id/release` — release to the student (`institution.grades.release`; **not** teaching assistants).
- `POST /academic-grades/:id/revise` — revise a released grade with reason (see `grade-revision-policy.md`).
- `GET /academic-grades/:id/history` — full `GradeRevision` history.
- Gradebook reads/exports: see `gradebook-calculations.md`.

## Release policy
Institution setting `gradeReleasePolicy`: `manual` (default — grading and releasing are separate acts, so staff can moderate before students see anything) or `auto` (grading releases immediately). Either way, **students only ever see `RELEASED` grades**: unreleased cells report status with `pointsAwarded: null` and no feedback. This confidentiality rule applies to every student-facing view (gradebook, assignment, progress) and to notifications, which never carry points or feedback.

## Excused and missing
Staff may mark a cell `EXCUSED` (leaves numerator and denominator) or `MISSING`. Missing counts as zero **only** when the institution's `missingGradePolicy` is `zero` **and** the due date has passed; default policy is `exclude`. See `gradebook-calculations.md` for exact math.
