# Completion Records

## Model
`AcademicCompletionRecord` certifies that a student met an institution's completion requirements for a cohort. At issuance it stores a **requirements snapshot** (thresholds and the student's measured values), so later settings changes never retroactively change what a record meant. Revocation is a status change with history, never deletion.

## Eligibility (real data only)
`GET /cohorts/:cohortId/completion/eligibility` evaluates, per student: curriculum percent (real enrollment/topic/quiz/project progress), grade percent (gradebook math over counted cells), and attendance percent (recorded sessions only) against institution thresholds — defaults curriculum 80%, grades 40%, attendance 75%, all configurable in settings; attendance drops out when `attendanceRequired: false`. Ungraded work and unrecorded attendance never count against a student in these inputs (see gradebook/attendance definitions).

## Issuance and revocation
- `POST /cohorts/:cohortId/completion/issue` — requires `institution.completion.issue` (owner, admin, academic director, department head).
- `POST /academic-completion/:id/revoke` — revoke with the record retained and audited.
- `GET /users/me/completion-records` — the student's own records (`institution.completion.read.own`); students cannot read others' records.

## Honest scope
A completion record is an **institution-issued platform record**, not an accredited certificate, degree, or government-recognized credential, and must not be presented as one. There is no public verification URL, digital signature, or credential-wallet export in B14.
