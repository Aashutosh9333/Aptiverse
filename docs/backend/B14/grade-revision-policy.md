# Grade Revision Policy

## Principle
Grades are academic records. Once released to a student, a grade is never silently edited: every change is a new `GradeRevision` row (append-only, DB-trigger enforced) with actor, timestamp, previous/new values, and reason. `GET /academic-grades/:id/history` exposes the full chain to authorized staff.

## Paths
- **Before release**: re-grading via `PUT /academic-submissions/:id/grade` updates the working grade; students see nothing until release, so no student-facing correction is needed. History is still recorded.
- **After release**: `POST /academic-grades/:id/revise` is the only correction path. It requires grade-write/release authority in scope (teaching assistants, who cannot release, cannot revise released grades) and a reason. The revised grade's release state follows institution policy; the student sees the current released value, staff see the whole history.
- **Status corrections** (e.g. `MISSING` → `EXCUSED`, late submission accepted after a missing mark) go through the same grade/revise endpoints and are likewise historied — a missing-zero under `missingGradePolicy: "zero"` is reversible by grading the late work, with the trail intact.

## Confidentiality
Revision reasons and feedback are staff/student-record data: never placed in notifications, never written to audit metadata (audit records that a revision happened, by whom, not the points/feedback). Exports of grade data require `institution.reports.export`/gradebook export permission and are audited.

## What B14 does not do
No grade-appeal workflow, no moderation/second-marker queue, no curving. Institutions needing appeals handle them outside the system and record the outcome via revise-with-reason.
