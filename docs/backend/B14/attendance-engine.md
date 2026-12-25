# Attendance Engine

## Model
`AttendanceSession` (a scheduled/recorded class session for a cohort) + `AttendanceRecord` per student per session. Statuses: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`, `NOT_RECORDED`.

## Endpoints
- `GET/POST /cohorts/:cohortId/attendance/sessions`
- `PUT /attendance-sessions/:id/records` — bulk record/correct a session's roster in one call.
- `GET /cohorts/:cohortId/attendance` — cohort summary (staff, `institution.attendance.read`).
- `GET /cohorts/:cohortId/students/:studentId/attendance` — one student (staff in scope, or the student themself via `attendance.read.own`).

Writes require `institution.attendance.write` (director, department head, instructor, teaching assistant). Program coordinators and mentors have no attendance write; mentors have no attendance access at all.

## Calculation (normative, `summarizeAttendance` in `core.ts`)
`percent = (PRESENT + 0.5 × LATE) / (PRESENT + ABSENT + LATE) × 100`, rounded to 2 decimals. `EXCUSED` and `NOT_RECORDED` are excluded from the denominator. `null` when no counted records exist — never a fabricated 0% or 100%.

## No inference rule
Attendance is only what staff recorded. B14 never infers presence from logins, submissions, discussion activity, or progress, and never auto-marks absence for unrecorded sessions (`NOT_RECORDED` stays neutral). If an institution does not take attendance, `attendanceRequired: false` in settings removes it from completion eligibility instead of inventing data. Default completion attendance threshold: 75% (configurable).
