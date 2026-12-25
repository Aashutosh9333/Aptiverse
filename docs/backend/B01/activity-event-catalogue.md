# Activity Event Catalogue
Server-generated only (no client create endpoint), same transaction as the
verified operation, idempotent via (userId, idempotencyKey).
| type | trigger | idempotency key |
|---|---|---|
| course_enrolled | POST /courses/:slug/enroll | course_enrolled:<pathId> |
| lesson_completed | POST /lessons/:slug/complete (first completion time kept) | lesson_completed:<topicId> |
| quiz_attempted | POST /lessons/:slug/quiz | quiz_attempted:<attemptId> |
| resource_saved | POST /resources/:id/save | resource_saved:<resourceId> |
| resource_submitted | POST /resource-submissions | resource_submitted:<id> |
| task_claimed | POST /tasks/:id/claim | task_claimed:<taskId> |
| submission_revision | POST /submissions/:id/revisions | submission_revision:<revisionId> |
| review_decision | POST /reviews/:id/decision (reviewer) | review_decision:<sub>:<decision>:<revisions> |
| evidence_issued | accept decision (contributor) | evidence_issued:<evidenceId> |
| feedback_responded | POST /submissions/:id/feedback-responses | feedback_responded:<feedbackId> |
Duration: durationKind=unavailable, durationSeconds=null until a measured
session source exists. Backfill (seed) converts only reliable timestamped rows
with the same keys; re-running creates no duplicates.
Achievements: first_enrollment, first_lesson, five_lessons, first_quiz,
first_claim, first_submission, first_evidence, ten_activities.
