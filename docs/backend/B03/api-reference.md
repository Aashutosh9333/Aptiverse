# B03 API Reference (summary; full spec in docs/api/openapi.yaml, 105 paths / 120 ops)

Queue: `GET /api/v1/reviews/queue` (filters `q,domain,status,assigned,
resubmission,overdue`, sort `oldest|newest|due|title`, page/limit ≤50),
`GET /reviews/queue/summary`, `GET /reviews/assigned` (mine),
`GET /reviews/completed` (`assigned=all` = all reviewers).
Reviewer: `GET /reviews/me/analytics`, `GET /reviews/me/activity`,
`GET|PATCH|PUT /reviews/me/preferences`.
Rubrics: `GET /review-rubrics`, `GET /review-rubrics/:id` (id or domain).
Requests: `GET /review-requests/:id`, `POST …/claim|assign|release|cancel|expire`,
`GET …/revisions`. Assignments: `POST /review-assignments/:id/start|release|reassign`.
Workspace (id = request | review | legacy submission id): `GET /reviews/:id`,
`GET /reviews/:id/history`, `PATCH /reviews/:id/draft`,
`PUT /reviews/:id/criteria/:criterionId`, `POST /reviews/:id/feedback`,
`POST /reviews/:id/decision` (`{decision|outcome, criteria[10] |
criteriaResults[], feedback?}`), aliases `POST /reviews/:id/claim|release|
reassignment|conflict-of-interest`.
Feedback: `POST /review-feedback/:id/response`, `PATCH /review-feedback/:id/resolve`.

Errors: 401 `UNAUTHORIZED`, 403 `REVIEWER_ONLY`/`SELF_REVIEW_FORBIDDEN`,
404 `REVIEW_NOT_FOUND`, 409 `ALREADY_ASSIGNED|ASSIGNED_TO_OTHER|ALREADY_DECIDED|
ALREADY_ACCEPTED|STALE_REVISION|DRAFT_CONFLICT|REVIEWER_UNAVAILABLE|
REVIEWER_AT_CAPACITY|NO_REVIEW_REQUEST`, 422 `CRITERIA_INCOMPLETE|
FEEDBACK_REQUIRED|INVALID_DECISION`. Decision response keeps the legacy
`{ok, decision, evidenceId}` plus request/assignment/score fields.
