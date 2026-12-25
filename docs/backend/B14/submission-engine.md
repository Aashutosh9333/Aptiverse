# Submission Engine

## Model
`AssignmentSubmission` is a student's current submission for an assignment; `AssignmentSubmissionRevision` rows are its immutable history. Revisions are append-only, enforced by a DB trigger — a resubmission creates a new revision, it never edits the old one. Staff and the student can therefore always see exactly what was submitted and when.

## Endpoints
- `POST/GET /academic-assignments/:id/submissions` — submit (student, `institution.submissions.submit`, own record only) / list (staff, `institution.submissions.read` in scope).
- `GET /academic-submissions/:id` — single submission; student sees only their own.
- `POST /academic-submissions/:id/revisions` — new revision, subject to the same window/late-policy decision as first submission.

## Rules
- Window enforcement is the pure `submissionDecision` (status, opens/closes, late policy); late submissions carry an `isLate` flag for grading.
- Submission bodies are confidential: never copied into notifications or audit metadata.
- A submission moves the grade cell to `SUBMITTED` (awaiting grading) — which is **pending, never zero** in gradebook math until graded or explicitly marked missing/excused.
- Students cannot read other students' submissions, even in the same cohort; staff read access is scope-checked (cohort/department/program/institution grant).

## Limits
File handling follows the platform's current local-filesystem storage; there is no virus scanning, plagiarism detection, or code execution/autograding in B14. Those must not be claimed in UI copy.
