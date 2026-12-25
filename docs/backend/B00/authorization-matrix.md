# B00.08 Authorization Matrix (Critical)
Identity only from validated server session; frontend-supplied ids/roles never trusted.
| Resource | Guest | Learner (owner) | Learner (other) | Reviewer | Admin |
|---|---|---|---|---|---|
| Public catalogue/tasks/resources | read | read | read | read | read |
| Notes/collections/saved | – | CRUD own | 404 | own only | own only |
| Enroll/complete/quiz/bookmark | – | own | – | own | own |
| Claim/submit/revise | – | own | 404 | own | own |
| Submission read | – | own | 403 | yes | yes |
| Review decision | – | 403 REVIEWER_ONLY | 403 | yes, not own (403 SELF_REVIEW) | yes, not own |
| Reviews assigned | – | 403 | 403 | yes | yes |
| Evidence read | – | own | Private 403 / Shared+Public ok | yes | yes |
| Evidence visibility/revoke | – | own | 404 | own only | own only |
| Notifications/state | – | own | – | own | own |
Verified by integration tests (cross-user, reviewer-only, self-review, evidence). Institution/hiring permissions deliberately not implemented (future phases). Conventions: requireAuth → requireRole/requireReviewer → ownership-scoped queries (404 for other users' private rows, 403 where existence is already known).
