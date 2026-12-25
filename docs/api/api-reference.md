# APTIVERSE API Reference

Implemented endpoints only. Machine-readable spec: [`openapi.yaml`](./openapi.yaml)
(OpenAPI 3.1). In non-production the API also serves a tiny dev viewer at
`GET /api/docs` and the spec at `GET /api/docs/openapi.yaml` (404 if the file
is not found; never registered in production).

## Base & auth

- Browser: same-origin `/api/*` on the web origin (`http://localhost:3000`
  locally); Next rewrites to Express (`http://localhost:4000`). Use the web
  origin from the browser so cookies stay host-only.
- Auth: Better Auth session cookie under `/api/auth/*` (email/password;
  anonymous, email-OTP and Google/GitHub exist in the handler but are
  env/config-gated). No bearer tokens; role is server-assigned only.
- **Guest vs signed-in:** catalogue reads (below) work as guest. Everything
  else needs a session — a guest gets `401 UNAUTHORIZED`. The web app's demo
  mode is local mock data, never an API response; do not treat it as account data.
- Every response carries `x-request-id` (an inbound one is honoured if sane).
  Authenticated responses are `Cache-Control: no-store`. JSON body limit 1 MB.

## Errors

```json
{ "success": false, "error": "ALREADY_CLAIMED", "message": "Task already claimed.",
  "details": { "submissionId": "SUB-1041" }, "submissionId": "SUB-1041",
  "requestId": "req_123" }
```

`error` is the stable string code clients switch on; `message` is human text;
plain-object `details` fields are also spread at the top level (legacy compat).
Better Auth endpoints return the library shape `{ code, message }` instead.
Legacy `501 { "error": "NOT_IMPLEMENTED" }` comes only from stub modules (below).

| Status | Codes |
|---|---|
| 400 | `INVALID_JSON`, `BAD_REQUEST` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN`, `REVIEWER_ONLY`, `SELF_REVIEW_FORBIDDEN`, `USER_BANNED` |
| 404 | `NOT_FOUND`, `TASK_/PATH_/LESSON_/NOTE_/RESOURCE_/COLLECTION_/SUBMISSION_/FEEDBACK_/EVIDENCE_/GOAL_/SEARCH_HISTORY_NOT_FOUND` |
| 409 | `CONFLICT`, `ALREADY_CLAIMED`, `ALREADY_ACCEPTED`, `INVALID_STATE`, `PATH_NOT_LIVE`, `REVISION_CONFLICT`, `PROJECT_LOCKED`, `PROJECT_VERIFIED`, `PROJECT_SUBMISSION`, `INVALID_TRANSITION` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 422 | `VALIDATION_ERROR`, `INVALID_QUERY`, `INVALID_PAGINATION`, `INVALID_SEARCH`, `INVALID_SEARCH_HISTORY`, `INVALID_RANGE`, `INVALID_TIMEZONE`, `INVALID_GOAL`, `INVALID_ANSWER/NOTE/COLLECTION/RESOURCE/SUBMISSION/REVISION/RESPONSE/DECISION/VISIBILITY`, `CRITERIA_INCOMPLETE`, `FEEDBACK_REQUIRED`, `NOT_ELIGIBLE`, `INVALID_PROJECT_QUERY`, `INVALID_PERSONAL_PROJECT`, `INVALID_ENROLLMENT`, `INVALID_TASK_PROGRESS`, `INVALID_WORKSPACE_ITEM`, `INVALID_REPOSITORY_URL` |
| 429 | `RATE_LIMITED` (+ `retryAfterSeconds`, `Retry-After` header) |
| 500 | `INTERNAL` (generic message in production) |
| 503 | `AUTH_NOT_CONFIGURED`, `DATABASE_UNAVAILABLE`, `SERVICE_UNAVAILABLE` |

Frontend: `apps/web/src/lib/api.ts` throws a typed `ApiError`
(`code`/`status`/`requestId`/`retryAfterSeconds`/`details`); a 401 outside
`/api/auth/*` fires the registered session-expiry handler.

## Pagination

List endpoints accept optional `limit` (integer 1–100) and `offset`
(integer ≥ 0); invalid values → `422 INVALID_PAGINATION`. Absent params
return all rows (pre-B00 behaviour). Responses are
`{ items, meta: { total, limit, offset, hasMore } }`.
`GET /tasks` and `GET /resources` also accept `q` (≤ 100 chars, else
`422 INVALID_QUERY`).

## Rate limits (defaults; `RATE_LIMIT_*` env-tunable, in-memory/single-instance)

| Policy | Applies to | Default |
|---|---|---|
| general | all API traffic except health probes | 300 / min per user-or-IP |
| sensitive | quiz, resource-submissions, claim, revisions, review decision | 60 / min |
| auth | credential/OTP paths under `/api/auth/*` | 20 / 15 min |

Exceeded → `429 RATE_LIMITED` with `retryAfterSeconds` in the body and
`Retry-After` / `X-RateLimit-Limit|Remaining|Reset` headers.

## Endpoints

Access: **public** = guest OK, **user** = session required,
**reviewer** = reviewer/admin role.

| Method & path | Access | Notes |
|---|---|---|
| GET `/api/v1/health` | public | `{status, uptime, version, env}`; rate-limit exempt |
| GET `/api/v1/health/db` | public | 200 `{status:"ok",db:"connected"}` / 503 legacy `{status:"error",db:"unavailable"}` |
| GET `/api/v1/learning-paths` | public | paths + ordered topics; paginated |
| GET `/api/v1/courses` | public | paths without topics; paginated |
| GET `/api/v1/tasks` | public | `q` on title; paginated |
| GET `/api/v1/tasks/:id` | public | id upper-cased; 404 `TASK_NOT_FOUND` |
| GET `/api/v1/resources` | public | `q` on title/description; paginated |
| GET `/api/v1/users/me` | user | `{user}` session user |
| GET `/api/v1/users/me/state` | user | full hydration state (enrolled/completed/bookmarks/saved/collections/submissions/notifications/notes) |
| GET `/api/v1/dashboard` | user | counters + latest 20 notifications |
| POST `/api/v1/courses/:slug/enroll` | user | 201, idempotent; 409 `PATH_NOT_LIVE` |
| POST `/api/v1/lessons/:slug/complete` | user | 200 progress row |
| POST `/api/v1/lessons/:slug/bookmark` | user | 201 `{ok:true}`, idempotent |
| POST `/api/v1/lessons/:slug/quiz` | user | 201 `{item, correct}`; body `{answer}`; sensitive limit |
| GET `/api/v1/notes` | user | own, newest first; paginated |
| POST `/api/v1/notes` | user | 201; `{title, content?, notebook?, tags?}` |
| PATCH `/api/v1/notes/:id` | user | requires `revision` (optimistic lock); 409 `REVISION_CONFLICT` |
| DELETE `/api/v1/notes/:id` | user | 204, soft delete |
| POST `/api/v1/resources/:id/save` | user | 201 `{ok:true}`, idempotent |
| GET `/api/v1/collections` | user | own, with items+resources; paginated |
| POST `/api/v1/collections` | user | 201; `{title}` 3–120 chars |
| POST `/api/v1/collections/:id/resources` | user | 201 `{ok:true}`; `{resourceId}`, idempotent |
| POST `/api/v1/resource-submissions` | user | 201; `{title, url}`; sensitive limit |
| POST `/api/v1/tasks/:id/claim` | user | 201 submission; 409 `ALREADY_CLAIMED`; sensitive limit |
| GET `/api/v1/submissions/:id` | user | owner/reviewer/admin; revisions+feedback+evidence+task |
| POST `/api/v1/submissions/:id/revisions` | user | 201; `{prUrl, summary, artifacts?, acSelf}`; sensitive limit |
| POST `/api/v1/submissions/:id/feedback-responses` | user | `{feedbackId, response}` |
| GET `/api/v1/reviews/queue` | reviewer | B03 unified queue (contribution+project); `q,domain,status,assigned,resubmission,overdue,sort,page,limit` |
| GET `/api/v1/reviews/queue/summary` | reviewer | real counts + workload |
| GET `/api/v1/reviews/assigned` | reviewer | my active assignments (ASSIGNED/IN_REVIEW); paginated |
| GET `/api/v1/reviews/completed` | reviewer | my decided reviews (`assigned=all` for all) |
| GET `/api/v1/reviews/me/analytics` | reviewer | own workload/outcomes/measured turnaround; no leaderboard |
| GET `/api/v1/reviews/me/activity` | reviewer | own review audit events; paginated |
| GET/PATCH/PUT `/api/v1/reviews/me/preferences` | reviewer | availability/capacity/expertise (enforced on claim) |
| GET `/api/v1/review-rubrics` · `/:id` | user | versioned rubrics (contribution/project), immutable published versions |
| GET `/api/v1/review-requests/:id` | user | contributor own / reviewer; rubric, feedback (draft private), history, eligibility |
| POST `/api/v1/review-requests/:id/claim` | reviewer | atomic self-claim; 409 if taken/at capacity/unavailable; no self-review |
| POST `/api/v1/review-requests/:id/assign` | reviewer | admin assigns another reviewer; self = claim |
| POST `/api/v1/review-requests/:id/release` | reviewer | back to PENDING, draft superseded |
| POST `/api/v1/review-requests/:id/cancel` | user | contributor own/admin before decision |
| POST `/api/v1/review-requests/:id/expire` | reviewer | admin only, unclaimed past due |
| GET `/api/v1/review-requests/:id/revisions` | user | revision comparison metadata (never executes repo code) |
| POST `/api/v1/review-assignments/:id/start` | reviewer | ASSIGNED → IN_REVIEW |
| POST `/api/v1/review-assignments/:id/release` · `/reassign` | reviewer | release / atomic reassign with eligibility checks |
| GET `/api/v1/reviews/:id` · `/history` | user | P11 workspace / all revision cycles; id = request, review, or legacy submission id |
| PATCH `/api/v1/reviews/:id/draft` | reviewer | private draft, `expectedVersion` optimistic lock |
| PUT `/api/v1/reviews/:id/criteria/:criterionId` | reviewer | score one rubric criterion (+feedback) |
| POST `/api/v1/reviews/:id/feedback` | reviewer | draft feedback, published atomically on decision |
| POST `/api/v1/reviews/:id/claim` · `/release` · `/reassignment` · `/conflict-of-interest` | reviewer | P17 aliases; reassign/conflict release with recorded reason |
| POST `/api/v1/reviews/:id/decision` | reviewer | `{decision|outcome, criteria[10]|criteriaResults[], feedback?}`; assigned reviewer (legacy unclaimed auto-claims atomically); no self-review; accept needs all required criteria, issues evidence exactly once; sensitive limit |
| POST `/api/v1/review-feedback/:id/response` | user | contributor response to published feedback |
| PATCH `/api/v1/review-feedback/:id/resolve` | reviewer | author/admin resolve/reopen |
| GET `/api/v1/evidence/:id` | user | owner/reviewer/admin, or any user if not `Private` |
| PATCH `/api/v1/evidence/:id/visibility` | user | own only; `{visibility, inPortfolio?}` |
| POST `/api/v1/evidence/:id/revoke` | user | own only; → `Private` + `shareRevoked` |
| GET `/api/v1/notifications` | user | own, newest first; paginated |
| POST `/api/v1/notifications/read-all` | user | `{ok:true}` |
| GET `/api/v1/search` | public* | FTS over paths/topics/resources/tasks/published projects (+own notes when signed in); `q,type(s),level,tech,source,date,personal,sort,page,limit`; *personal filters need auth (401); search rate limit |
| GET `/api/v1/search/suggestions` | public* | prefix titles + own history + trending; `q,limit` |
| GET `/api/v1/search/trending` | public | anonymous 7-day aggregate, min count 3 |
| GET `/api/v1/search/categories` | public* | real facets: type counts, techs, levels, sources |
| GET `/api/v1/search/history` | user | own history, newest first |
| POST `/api/v1/search/history` | user | record intentional search `{query, filters?, resultCount?}` → 201 |
| DELETE `/api/v1/search/history/:id` | user | 204; cross-user 404 |
| DELETE `/api/v1/search/history` | user | clear own history `{ok, deleted}` |
| GET `/api/v1/analytics/me/overview` | user | counts + streak + learning-time availability; `days` 1–366, `tz` IANA |
| GET `/api/v1/analytics/me/activity` | user | zero-filled daily series + recent + by-type |
| GET `/api/v1/analytics/me/streak` | user | current/longest streak in `tz` |
| GET `/api/v1/analytics/me/learning-time` | user | measured only, else explicit unavailable |
| GET `/api/v1/analytics/me/courses` | user | enrolled path progress + next lesson |
| GET `/api/v1/analytics/me/skills` | user | exposure vs verified (evidence) skills |
| GET `/api/v1/analytics/me/quizzes` | user | attempts/accuracy/per-topic |
| GET `/api/v1/analytics/me/contributions` | user | claims/submissions/revisions/evidence |
| GET `/api/v1/analytics/me/achievements` | user | deterministic milestones (not evidence) |
| GET `/api/v1/goals` | user | own goals + server progress; `?status=` |
| POST `/api/v1/goals` | user | `{title, metricType?, targetValue, targetDate?}` → 201; sensitive limit |
| GET `/api/v1/goals/:id/progress` | user | own goal + progress; cross-user 404 |
| PATCH `/api/v1/goals/:id` | user | partial update; sensitive limit |
| DELETE `/api/v1/goals/:id` | user | 204; cross-user 404 |
| GET `/api/v1/projects` | public* | catalogue: `q,tab,category,level,mode,tech,skill,sort,page,limit`; deterministic recommendations+reasons; *personal tabs (mine/saved/completed) need auth |
| GET `/api/v1/projects/categories` | public | facets: categories/technologies/skills/levels/modes |
| GET `/api/v1/projects/recommendations` | public | deterministic, transparent reasons (no AI) |
| POST `/api/v1/projects/personal` | user | private personal project + template milestones + enroll → 201 |
| GET `/api/v1/projects/:id` | public* | detail by id/slug; *private only owner, else 404 |
| GET `/api/v1/projects/:id/workspace` | public* | workspace or labelled guest/not-enrolled preview (zero progress) |
| GET `/api/v1/projects/:id/milestones` | public* | milestones + tasks |
| GET `/api/v1/projects/:id/resources` | public* | curated resources |
| POST/DELETE `/api/v1/projects/:id/save` | user | save (201, idempotent) / unsave |
| POST `/api/v1/projects/:id/enroll` | user | duplicate-safe; reactivates paused/archived keeping progress |
| GET `/api/v1/users/me/saved-projects` | user | own saved projects |
| GET `/api/v1/users/me/projects` | user | own enrollments + server progress; `?status=` |
| GET `/api/v1/users/me/projects/:id` | user | own workspace; 404 when not enrolled |
| PATCH `/api/v1/users/me/projects/:id` | user | status active/paused/archived + URLs/summary; completed is server-only |
| GET `/api/v1/users/me/projects/:id/workspace` | user | own workspace; 404 when not enrolled |
| GET `/api/v1/users/me/projects/:id/progress` | user | `{progress, readiness, milestones}`; 100% ≠ verified evidence |
| GET `/api/v1/users/me/projects/:id/activity` | user | timeline: activity + revisions + feedback |
| GET `/api/v1/users/me/projects/:id/coach` | user | rule-based coach (labelled simulation, not AI) |
| PATCH `/api/v1/users/me/projects/:id/tasks/:taskId` | user | task progress; 409 `PROJECT_LOCKED` while submitted/under review/verified |
| GET/POST `/api/v1/users/me/projects/:id/items` | user | workspace items (note/test_case/deliverable/architecture_decision/custom_task) |
| PATCH/DELETE `/api/v1/users/me/projects/:id/items/:itemId` | user | own item only; cross-user 404 |
| GET/PATCH/DELETE `/api/v1/users/me/projects/:id/repository` | user | GitHub URL/branch only; stats explicitly unavailable, never fabricated |
| GET `/api/v1/users/me/projects/:id/submission` | user | submission/readiness/eligibility/feedback/evidence |
| POST `/api/v1/users/me/projects/:id/submission/revisions` | user | submit/append immutable revision; 422 `NOT_ELIGIBLE` with `details.missing`; shared review workflow (B03 adapter) |
| POST `/api/auth/sign-up/email` | public | Better Auth; `{name, email, password}` (min 8); sets cookie |
| POST `/api/auth/sign-in/email` | public | Better Auth; `{email, password}`; sets cookie |
| POST `/api/auth/sign-out` | user | Better Auth; body `{}` |
| GET `/api/auth/get-session` | public | Better Auth session or `null` |

Success envelopes: `{ item }` single, `{ items, meta }` list, `{ ok: true }`
acknowledgement (plus endpoint extras noted above). Item payloads are
database row shapes.

### B04 Portfolio & Public Profile Engine

| Endpoint | Access | Notes |
|---|---|---|
| GET `/api/v1/profiles/handle-availability` | public | B04 handleAvailability |
| PATCH `/api/v1/me/handle` | user | B04 myHandle |
| GET `/api/v1/profiles/:handle` | public | B04 profileByHandle |
| GET `/api/v1/me/profile` | user | B04 myProfile |
| PATCH `/api/v1/me/profile` | user | B04 myProfile |
| GET `/api/v1/me/profile/summary` | user | B04 myProfileSummary |
| GET `/api/v1/public/profiles` | public | B04 publicProfiles |
| GET `/api/v1/public/profiles/:handle` | public | B04 publicProfile |
| GET `/api/v1/public/profiles/:handle/projects` | public | B04 publicProfileProjects |
| GET `/api/v1/public/profiles/:handle/evidence` | public | B04 publicProfileEvidence |
| POST `/api/v1/public/profiles/:handle/view` | public | B04 publicProfileView |
| POST `/api/v1/public/profiles/:handle/interactions` | public | B04 publicProfileInteractions |
| POST `/api/v1/public/profiles/:handle/contact` | public | B04 publicProfileContact |
| POST `/api/v1/public/profiles/:handle/report` | public | B04 publicProfileReport |
| GET `/api/v1/me/portfolio` | user | B04 myPortfolio |
| PATCH `/api/v1/me/portfolio` | user | B04 myPortfolio |
| GET `/api/v1/me/portfolio/preview` | user | B04 myPortfolioPreview |
| PATCH `/api/v1/me/portfolio/sections` | user | B04 myPortfolioSections |
| POST `/api/v1/me/portfolio/publish` | user | B04 myPortfolioPublish |
| POST `/api/v1/me/portfolio/unpublish` | user | B04 myPortfolioUnpublish |
| GET `/api/v1/me/portfolio/publications` | user | B04 myPortfolioPublications |
| GET `/api/v1/me/portfolio/analytics` | user | B04 myPortfolioAnalytics |
| GET `/api/v1/me/portfolio/contact-messages` | user | B04 myPortfolioContactMessages |
| GET `/api/v1/me/portfolio/skills` | user | B04 myPortfolioSkills |
| GET `/api/v1/me/portfolio/skills/available` | user | B04 myPortfolioSkillsAvailable |
| POST `/api/v1/me/portfolio/skills` | user | B04 myPortfolioSkills |
| PATCH `/api/v1/me/portfolio/skills/:id` | user | B04 myPortfolioSkill |
| DELETE `/api/v1/me/portfolio/skills/:id` | user | B04 myPortfolioSkill |
| PUT `/api/v1/me/portfolio/skills/order` | user | B04 myPortfolioOrder |
| GET `/api/v1/me/portfolio/projects` | user | B04 myPortfolioProjects |
| GET `/api/v1/me/portfolio/projects/available` | user | B04 myPortfolioProjectsAvailable |
| POST `/api/v1/me/portfolio/projects` | user | B04 myPortfolioProjects |
| PATCH `/api/v1/me/portfolio/projects/:id` | user | B04 myPortfolioProject |
| DELETE `/api/v1/me/portfolio/projects/:id` | user | B04 myPortfolioProject |
| PUT `/api/v1/me/portfolio/projects/order` | user | B04 myPortfolioOrder |
| GET `/api/v1/me/portfolio/contributions` | user | B04 myPortfolioContributions |
| GET `/api/v1/me/portfolio/contributions/available` | user | B04 myPortfolioContributionsAvailable |
| POST `/api/v1/me/portfolio/contributions` | user | B04 myPortfolioContributions |
| PATCH `/api/v1/me/portfolio/contributions/:id` | user | B04 myPortfolioContribution |
| DELETE `/api/v1/me/portfolio/contributions/:id` | user | B04 myPortfolioContribution |
| PUT `/api/v1/me/portfolio/contributions/order` | user | B04 myPortfolioOrder |
| GET `/api/v1/me/portfolio/evidence` | user | B04 myPortfolioEvidence |
| GET `/api/v1/me/portfolio/evidence/available` | user | B04 myPortfolioEvidenceAvailable |
| POST `/api/v1/me/portfolio/evidence` | user | B04 myPortfolioEvidence |
| PATCH `/api/v1/me/portfolio/evidence/:id` | user | B04 myPortfolioEvidenceItem |
| DELETE `/api/v1/me/portfolio/evidence/:id` | user | B04 myPortfolioEvidenceItem |
| PUT `/api/v1/me/portfolio/evidence/order` | user | B04 myPortfolioOrder |
| POST `/api/v1/me/media/:kind` | user | B04 myMedia |
| DELETE `/api/v1/me/media/:id` | user | B04 myMediaItem |
| GET `/api/v1/media/:id` | public | B04 media |
| GET `/api/v1/me/education` | user | B04 myEducation |
| POST `/api/v1/me/education` | user | B04 myEducation |
| PATCH `/api/v1/me/education/:id` | user | B04 myEducationItem |
| DELETE `/api/v1/me/education/:id` | user | B04 myEducationItem |
| PUT `/api/v1/me/education/order` | user | B04 myRecordOrder |
| GET `/api/v1/me/experience` | user | B04 myExperience |
| POST `/api/v1/me/experience` | user | B04 myExperience |
| PATCH `/api/v1/me/experience/:id` | user | B04 myExperienceItem |
| DELETE `/api/v1/me/experience/:id` | user | B04 myExperienceItem |
| PUT `/api/v1/me/experience/order` | user | B04 myRecordOrder |
| GET `/api/v1/me/certifications` | user | B04 myCertifications |
| POST `/api/v1/me/certifications` | user | B04 myCertifications |
| PATCH `/api/v1/me/certifications/:id` | user | B04 myCertificationItem |
| DELETE `/api/v1/me/certifications/:id` | user | B04 myCertificationItem |
| PUT `/api/v1/me/certifications/order` | user | B04 myRecordOrder |
| GET `/api/v1/me/social-links` | user | B04 mySocialLinks |
| POST `/api/v1/me/social-links` | user | B04 mySocialLinks |
| PATCH `/api/v1/me/social-links/:id` | user | B04 mySocialLinkItem |
| DELETE `/api/v1/me/social-links/:id` | user | B04 mySocialLinkItem |
| PUT `/api/v1/me/social-links/order` | user | B04 myRecordOrder |
| GET `/api/v1/me/resume-data` | user | B04 myResumeData |

### B05 Jobs & Application Management

| Endpoint | Access | Notes |
|---|---|---|
| POST `/api/v1/organizations` | user | Create organization (creator becomes owner) |
| GET `/api/v1/me/organizations` | user | My organization memberships |
| GET `/api/v1/companies/:slug` | public | Public company DTO + eligible jobs |
| GET `/api/v1/companies/:slug/jobs` | public | Company eligible jobs |
| GET `/api/v1/organizations/:id` | member | Organization + members (members only) |
| PATCH `/api/v1/organizations/:id` | org-admin | Update organization (optimistic version) |
| POST `/api/v1/organizations/:id/members` | org-admin | Add/reactivate member |
| PATCH `/api/v1/organizations/:id/members/:memberId` | owner | Change member role/status |
| DELETE `/api/v1/organizations/:id/members/:memberId` | org-admin | Remove member |
| POST `/api/v1/organizations/:id/verification-request` | org-admin | Request platform verification |
| POST `/api/v1/admin/organizations/:id/verification` | platform-admin | Decide organization verification |
| POST `/api/v1/organizations/:id/jobs` | org-recruiter | Create draft job |
| GET `/api/v1/organizations/:id/jobs` | member | Organization jobs (all statuses) |
| PATCH `/api/v1/jobs/:id` | org-recruiter | Edit job |
| POST `/api/v1/jobs/:id/publication` | org-recruiter | Publish/pause/resume/close/archive/reopen |
| GET `/api/v1/jobs/:id/screening-questions` | public | Screening questions for eligible job |
| POST `/api/v1/jobs/:id/screening-questions` | org-recruiter | Add screening question (draft only) |
| DELETE `/api/v1/jobs/:id/screening-questions/:questionId` | org-recruiter | Delete screening question (draft only) |
| GET `/api/v1/jobs` | public | Job catalogue: search/filters/sort/pagination, eligible only |
| GET `/api/v1/jobs/categories` | public | Job categories with counts |
| GET `/api/v1/jobs/filters` | public | Catalogue filter facets |
| GET `/api/v1/jobs/recommended` | user | Deterministic recommendations with reasons |
| GET `/api/v1/jobs/:id/related` | public | Related eligible jobs |
| GET `/api/v1/jobs/:id/match` | user | Explainable represented-skill match |
| GET `/api/v1/jobs/:id/skill-gaps` | user | Skill gaps (not represented != lacks) |
| GET `/api/v1/jobs/:id` | public | Job details DTO (draft/archived private) |
| GET `/api/v1/me/saved-jobs` | user | Saved jobs |
| PUT `/api/v1/me/saved-jobs/:jobId` | user | Save job (idempotent) |
| DELETE `/api/v1/me/saved-jobs/:jobId` | user | Unsave job (idempotent) |
| GET `/api/v1/me/job-alerts` | user | Job alerts |
| POST `/api/v1/me/job-alerts` | user | Create job alert |
| PATCH `/api/v1/me/job-alerts/:id` | user | Update job alert |
| DELETE `/api/v1/me/job-alerts/:id` | user | Delete job alert |
| POST `/api/v1/jobs/:id/application-draft` | user | Create or resume private draft |
| GET `/api/v1/me/application-drafts` | user | My drafts |
| PATCH `/api/v1/me/applications/:id` | user | Update draft (fields/documents/selections/answers) |
| DELETE `/api/v1/me/applications/:id` | user | Discard draft |
| POST `/api/v1/me/documents/:kind` | user | Upload resume/cover_letter/supporting (raw bytes, x-file-name) |
| GET `/api/v1/me/documents` | user | My documents |
| DELETE `/api/v1/me/documents/:id` | user | Delete unsubmitted document |
| POST `/api/v1/me/documents/:id/download-link` | user | Short-lived signed download link |
| GET `/api/v1/application-documents/:id/download` | signed-token | Download via signed token |
| POST `/api/v1/me/applications/:id/submit` | user | Submit draft (transactional snapshot) |
| POST `/api/v1/jobs/:id/applications` | user | Direct apply (draft+fields+submit) |
| GET `/api/v1/me/applications` | user | My applications (tab/status/search/sort/page) |
| GET `/api/v1/me/applications/summary` | user | Application counts + response rate |
| GET `/api/v1/me/application-analytics` | user | Summary + 12-week submissions |
| GET `/api/v1/me/applications/:id` | user | Application detail (owner only) |
| GET `/api/v1/me/applications/:id/timeline` | user | Candidate-visible timeline (no internal notes) |
| POST `/api/v1/me/applications/:id/withdraw` | user | Withdraw application |
| POST `/api/v1/me/applications/:id/transition` | user | Candidate transition guard (withdraw only) |
| POST `/api/v1/me/external-applications` | user | Track external application (self-reported) |
| PATCH `/api/v1/me/external-applications/:id` | user | Update tracked external application |
| GET `/api/v1/me/interviews` | user | My interviews |
| POST `/api/v1/me/interviews/:id/reschedule-request` | user | Request interview reschedule |
| GET `/api/v1/me/application-options` | user | Owned evidence/project options |
| POST `/api/v1/organizations/:id/applications/:applicationId/transition` | org-recruiter | Organization status transition (B06 foundation) |
| POST `/api/v1/organizations/:id/applications/:applicationId/interviews` | org-recruiter | Schedule interview (B06 foundation) |


### B06 Recruitment / Hiring / ATS

Permission matrix + Limited definitions: `docs/backend/B06/permission-matrix.md`.
Backend enforces organization isolation on every action; other-org and
draft applications return 404. Human decisions only — no auto-reject,
auto-shortlist or auto-advance.

| Endpoint | Access | Notes |
|---|---|---|
| POST `/api/v1/admin/organizations/:id/suspension` | platform-admin | Platform-admin suspend/reinstate organization (member read-only, catalogue hidden) |
| POST `/api/v1/invitations/accept` | user/org-member (matrix) | Accept invitation (recipient-bound, single-use, hash-only token) |
| POST `/api/v1/invitations/decline` | user/org-member (matrix) | Decline invitation (recipient-bound) |
| POST `/api/v1/jobs/:id/duplicate` | user/org-member (matrix) | Duplicate job as draft (no candidates copied) |
| GET `/api/v1/jobs/:id/preview` | user/org-member (matrix) | Member job preview with screening/team counts |
| GET `/api/v1/jobs/:id/revisions` | user/org-member (matrix) | Job revision history |
| PATCH `/api/v1/jobs/:id/screening-questions/:questionId` | user/org-member (matrix) | Edit screening question (draft only, versioned, sensitive rejected) |
| PUT `/api/v1/jobs/:id/screening-questions/order` | user/org-member (matrix) | Reorder screening questions (draft only) |
| GET `/api/v1/me/offers` | user/org-member (matrix) | Candidate offers (drafts never visible) |
| GET `/api/v1/me/offers/:offerId` | user/org-member (matrix) | Candidate offer detail |
| POST `/api/v1/me/offers/:offerId/accept` | user/org-member (matrix) | Accept offer (confirm; not hiring, not e-signature) |
| POST `/api/v1/me/offers/:offerId/decline` | user/org-member (matrix) | Decline offer (confirm) |
| GET `/api/v1/me/information-requests` | user/org-member (matrix) | Candidate information requests |
| POST `/api/v1/me/information-requests/:id/respond` | user/org-member (matrix) | Respond to information request |
| GET `/api/v1/organizations/:id/members` | user/org-member (matrix) | List members (role-scoped) |
| GET `/api/v1/organizations/:id/permissions` | user/org-member (matrix) | Caller permission grants |
| POST `/api/v1/organizations/:id/transfer-ownership` | user/org-member (matrix) | Transfer ownership (owner only, last-owner protected) |
| GET `/api/v1/organizations/:id/invitations` | user/org-member (matrix) | List invitations |
| POST `/api/v1/organizations/:id/invitations` | user/org-member (matrix) | Invite member (secure link once; email not claimed sent) |
| PATCH `/api/v1/organizations/:id/invitations/:invitationId` | user/org-member (matrix) | Resend invitation (revokes previous token) |
| DELETE `/api/v1/organizations/:id/invitations/:invitationId` | user/org-member (matrix) | Revoke invitation |
| GET `/api/v1/organizations/:id/dashboard` | user/org-member (matrix) | Hiring dashboard (actual scope-limited metrics) |
| GET `/api/v1/organizations/:id/analytics` | user/org-member (matrix) | Organization analytics with definitions |
| GET `/api/v1/organizations/:id/jobs/:jobId/analytics` | user/org-member (matrix) | Job analytics with definitions |
| GET `/api/v1/organizations/:id/jobs/:jobId/pipeline` | user/org-member (matrix) | Pipeline columns, totals, bounded candidates |
| PATCH `/api/v1/organizations/:id/jobs/:jobId/pipeline/stages` | user/org-member (matrix) | Rename/reorder active stages (keys/terminal immutable) |
| GET `/api/v1/organizations/:id/jobs/:jobId/candidates` | user/org-member (matrix) | Candidate search/filter/sort (paginated) |
| POST `/api/v1/organizations/:id/jobs/:jobId/candidates/bulk` | user/org-member (matrix) | Bulk move/tag/assign/reject (max 50, per-item results) |
| POST `/api/v1/organizations/:id/jobs/:jobId/candidates/export` | user/org-member (matrix) | Minimal-PII CSV export (max 200, audited) |
| GET `/api/v1/organizations/:id/applications/:applicationId` | user/org-member (matrix) | Candidate review detail (snapshot vs current; viewer summary-only) |
| POST `/api/v1/organizations/:id/applications/:applicationId/move` | user/org-member (matrix) | Move pipeline stage (gated, version-checked) |
| POST `/api/v1/organizations/:id/applications/:applicationId/decision` | user/org-member (matrix) | Shortlist/advance/reject/request information (human only) |
| POST `/api/v1/organizations/:id/applications/:applicationId/assign` | user/org-member (matrix) | Assign reviewer |
| GET `/api/v1/organizations/:id/applications/:applicationId/notes` | user/org-member (matrix) | Candidate notes (team + own private) |
| POST `/api/v1/organizations/:id/applications/:applicationId/notes` | user/org-member (matrix) | Add team/private note (never candidate-visible) |
| PATCH `/api/v1/organizations/:id/notes/:noteId` | user/org-member (matrix) | Edit own note |
| DELETE `/api/v1/organizations/:id/notes/:noteId` | user/org-member (matrix) | Delete own note |
| GET `/api/v1/organizations/:id/tags` | user/org-member (matrix) | Organization candidate tags |
| POST `/api/v1/organizations/:id/tags` | user/org-member (matrix) | Create tag (protected attributes rejected) |
| POST `/api/v1/organizations/:id/applications/:applicationId/tags` | user/org-member (matrix) | Tag candidate |
| DELETE `/api/v1/organizations/:id/applications/:applicationId/tags/:tagId` | user/org-member (matrix) | Untag candidate |
| GET `/api/v1/organizations/:id/jobs/:jobId/evaluation-criteria` | user/org-member (matrix) | Job evaluation criteria |
| POST `/api/v1/organizations/:id/jobs/:jobId/evaluation-criteria` | user/org-member (matrix) | Create evaluation criterion |
| PATCH `/api/v1/organizations/:id/evaluation-criteria/:criterionId` | user/org-member (matrix) | Update evaluation criterion |
| DELETE `/api/v1/organizations/:id/evaluation-criteria/:criterionId` | user/org-member (matrix) | Deactivate evaluation criterion (soft) |
| GET `/api/v1/organizations/:id/applications/:applicationId/evaluations` | user/org-member (matrix) | Candidate evaluations (submitted + own drafts) |
| POST `/api/v1/organizations/:id/applications/:applicationId/evaluations` | user/org-member (matrix) | Save evaluation draft (private; never auto-decides) |
| PATCH `/api/v1/organizations/:id/evaluations/:evaluationId` | user/org-member (matrix) | Edit own draft evaluation |
| POST `/api/v1/organizations/:id/evaluations/:evaluationId/submit` | user/org-member (matrix) | Submit evaluation (immutable) |
| GET `/api/v1/organizations/:id/evaluations` | user/org-member (matrix) | Organization evaluations in scope |
| GET `/api/v1/organizations/:id/jobs/:jobId/team` | user/org-member (matrix) | Job hiring team with workload |
| POST `/api/v1/organizations/:id/jobs/:jobId/team` | user/org-member (matrix) | Add hiring-team member (limited scopes enforced) |
| PATCH `/api/v1/organizations/:id/jobs/:jobId/team/:teamMemberId` | user/org-member (matrix) | Update hiring-team member/document grant |
| DELETE `/api/v1/organizations/:id/jobs/:jobId/team/:teamMemberId` | user/org-member (matrix) | Remove hiring-team member |
| GET `/api/v1/organizations/:id/activity` | user/org-member (matrix) | Recruitment activity (no note/evaluation content) |
| GET `/api/v1/organizations/:id/audit` | user/org-member (matrix) | Append-only recruitment audit (owner/admin) |
| GET `/api/v1/organizations/:id/interviews` | user/org-member (matrix) | Organization interviews |
| GET `/api/v1/organizations/:id/jobs/:jobId/interviews` | user/org-member (matrix) | Job interviews |
| GET `/api/v1/organizations/:id/interviews/:interviewId` | user/org-member (matrix) | Interview detail |
| PATCH `/api/v1/organizations/:id/interviews/:interviewId` | user/org-member (matrix) | Reschedule/update interview (conflict-checked) |
| POST `/api/v1/organizations/:id/interviews/:interviewId/action` | user/org-member (matrix) | Cancel/complete/no-show interview (no auto-advance) |
| POST `/api/v1/organizations/:id/interviews/:interviewId/participants` | user/org-member (matrix) | Add interview participant |
| DELETE `/api/v1/organizations/:id/interviews/:interviewId/participants/:participantId` | user/org-member (matrix) | Remove interview participant |
| GET `/api/v1/organizations/:id/interviews/:interviewId/feedback` | user/org-member (matrix) | Interview feedback (submitted + own draft) |
| POST `/api/v1/organizations/:id/interviews/:interviewId/feedback` | user/org-member (matrix) | Save feedback draft (private) |
| PATCH `/api/v1/organizations/:id/interview-feedback/:feedbackId` | user/org-member (matrix) | Edit own draft feedback |
| POST `/api/v1/organizations/:id/interview-feedback/:feedbackId/submit` | user/org-member (matrix) | Submit feedback (immutable) |
| POST `/api/v1/organizations/:id/applications/:applicationId/offers` | user/org-member (matrix) | Create draft offer (candidate-invisible) |
| GET `/api/v1/organizations/:id/offers` | user/org-member (matrix) | Organization offers (interviewer/viewer denied) |
| GET `/api/v1/organizations/:id/jobs/:jobId/offers` | user/org-member (matrix) | Job offers |
| GET `/api/v1/organizations/:id/offers/:offerId` | user/org-member (matrix) | Offer detail with revisions |
| PATCH `/api/v1/organizations/:id/offers/:offerId` | user/org-member (matrix) | Revise offer (new revision; approved/sent back to draft) |
| POST `/api/v1/organizations/:id/offers/:offerId/action` | user/org-member (matrix) | Submit approval/approve/send/withdraw offer |
| POST `/api/v1/organizations/:id/applications/:applicationId/confirm-hiring` | user/org-member (matrix) | Confirm hiring after accepted offer (vacancy-checked) |

Changed in B06: `GET /api/v1/me/organizations` and organization detail now
include role permissions + organization status; organization job list is
scope-filtered with application counts; B05 organization transition now
runs through the B06 pipeline gates (HIRED only via confirm-hiring,
REJECTED needs confirm+reason, OFFERED needs a sent/accepted offer);
document download supports `?preview=1` inline PDF with CSP sandbox.

## B07 Messaging/Inbox (42 operations + Socket.IO)

Socket.IO protocol v1 at `/api/socket.io` (same service, persist→ack→broadcast; see `docs/backend/B07/socket-protocol.md`). Non-participants get 404; anonymous/guest gets 403 ACCOUNT_REQUIRED; not end-to-end encrypted.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/v1/messaging/conversations` | registered | My conversations (cursor, filter/type/q, unread) |
| POST | `/api/v1/messaging/conversations` | registered | Create direct (202=request) or group |
| GET | `/api/v1/messaging/conversations/:id` | participant | Conversation + participants + context + canSend |
| PATCH | `/api/v1/messaging/conversations/:id` | owner/admin | Rename/describe group-like conversation |
| POST | `/api/v1/messaging/conversations/:id/archive` | participant | Archive for me only |
| POST | `/api/v1/messaging/conversations/:id/mute` | participant | Mute notifications for me only |
| POST | `/api/v1/messaging/conversations/:id/pin` | participant | Pin for me only |
| POST | `/api/v1/messaging/conversations/:id/leave` | participant | Leave (others keep history) |
| POST | `/api/v1/messaging/conversations/:id/read` | participant | Advance delivered/read cursors (monotonic) |
| GET | `/api/v1/messaging/conversations/:id/messages` | participant | History cursor/after/around |
| POST | `/api/v1/messaging/conversations/:id/messages` | participant | Send (idempotent clientMessageId) |
| GET | `/api/v1/messaging/conversations/:id/messages/:messageId` | participant | One message |
| PATCH | `/api/v1/messaging/conversations/:id/messages/:messageId` | sender | Edit within 24h |
| DELETE | `/api/v1/messaging/conversations/:id/messages/:messageId` | sender/mod | Delete me/everyone |
| POST | `/api/v1/messaging/conversations/:id/messages/:messageId/reactions` | participant | Toggle reaction |
| POST | `/api/v1/messaging/conversations/:id/attachments` | participant | Upload private draft (raw, x-file-name) |
| GET | `/api/v1/messaging/attachments/:id/download` | participant | Download (nosniff, no-store) |
| DELETE | `/api/v1/messaging/attachments/:id` | uploader | Delete draft attachment |
| POST | `/api/v1/messaging/conversations/:id/avatar` | participant | Set conversation avatar |
| GET | `/api/v1/messaging/conversations/:id/avatar` | participant | Get conversation avatar |
| POST | `/api/v1/messaging/conversations/:id/participants` | owner/admin | Invite participant |
| DELETE | `/api/v1/messaging/conversations/:id/participants/:userId` | owner/admin | Remove participant |
| PATCH | `/api/v1/messaging/conversations/:id/participants/:userId` | owner | Set role OWNER/ADMIN/MEMBER |
| GET | `/api/v1/messaging/invitations` | registered | My pending invitations/requests |
| POST | `/api/v1/messaging/invitations/:id/accept` | invitee | Accept invitation/request |
| POST | `/api/v1/messaging/invitations/:id/decline` | invitee | Decline invitation/request |
| GET | `/api/v1/messaging/search` | registered | Private message search (participant-scoped) |
| GET | `/api/v1/messaging/unread-count` | registered | Unread total (muted/archived excluded) |
| GET | `/api/v1/messaging/users/search` | registered | Discoverable people (no email search) |
| GET | `/api/v1/messaging/presence` | registered | Authorized presence snapshot |
| GET | `/api/v1/messaging/blocks` | registered | My blocks |
| POST | `/api/v1/messaging/blocks` | registered | Block user (private) |
| DELETE | `/api/v1/messaging/blocks/:userId` | registered | Unblock user |
| POST | `/api/v1/messaging/reports` | registered | Report (confidential, deduped) |
| GET | `/api/v1/messaging/reports/mine` | registered | My reports |
| GET | `/api/v1/messaging/reports` | admin | Moderation queue (audited) |
| PATCH | `/api/v1/messaging/reports/:id` | admin | Resolve report |
| GET | `/api/v1/messaging/preferences` | registered | My messaging preferences |
| PATCH | `/api/v1/messaging/preferences` | registered | Update messaging preferences |
| POST | `/api/v1/applications/:id/conversation` | candidate/org | Open recruitment conversation |
| POST | `/api/v1/reviews/:id/conversation` | contributor/reviewer | Open review conversation |
| POST | `/api/v1/projects/:id/conversation` | owner/enrollee | Open project conversation |


## B08 Settings / Preferences / Privacy / Security

Registered account required (guest = `403 ACCOUNT_REQUIRED`), except the
public enumeration-safe reset request. Strict allowlists (mass assignment =
422), optimistic `version` on category patches (409 `VERSION_CONFLICT`),
recent authentication for consequential actions (403 `REAUTH_REQUIRED`).
Password/MFA/OAuth/sessions are official Better Auth; DTOs never contain
hashes or tokens. Email (Resend), Google/GitHub OAuth and push are explicit
in the bootstrap `channels`/`providers` availability — unconfigured means
stored preference only, never simulated delivery. Full docs:
`docs/backend/B08/`.

| Method | Path | Access | Summary |
|---|---|---|---|
| GET | `/api/v1/me/settings` | registered | Settings bootstrap (all categories, availability, versions) |
| PATCH | `/api/v1/me/settings/<category>` | registered | Patch one settings category (strict allowlist, optimistic version) |
| GET | `/api/v1/me/settings/blocked` | registered | List blocked users (B07 rows, optional q) |
| POST | `/api/v1/me/settings/blocked` | registered | Block a user |
| DELETE | `/api/v1/me/settings/blocked/<userId>` | registered | Unblock (does not restore conversations) |
| GET | `/api/v1/me/settings/organizations` | registered | My memberships + pending invitations (no tokens) |
| POST | `/api/v1/me/settings/organizations/<id>/leave` | registered | Leave organization (last-owner guard) |
| POST | `/api/v1/me/settings/security/password/change` | registered | Change password (Better Auth, revokes other sessions) |
| POST | `/api/v1/me/settings/security/password/set` | registered | Set first password for OAuth-only account |
| POST | `/api/v1/settings/password/reset-request` | registered | Password reset request (enumeration-safe 202) |
| POST | `/api/v1/me/settings/security/email/resend-verification` | registered | Resend email verification |
| POST | `/api/v1/me/settings/security/email/change` | registered | Change email (activates only after verification) |
| POST | `/api/v1/me/settings/security/two-factor/enable` | registered | Start TOTP enrolment (totpURI + backup codes once) |
| POST | `/api/v1/me/settings/security/two-factor/verify` | registered | Verify TOTP code and activate 2FA |
| POST | `/api/v1/me/settings/security/two-factor/disable` | registered | Disable 2FA (password) |
| POST | `/api/v1/me/settings/security/two-factor/backup-codes` | registered | Regenerate recovery codes (password) |
| GET | `/api/v1/me/settings/security/sessions` | registered | Active sessions (safe DTO, no tokens) |
| DELETE | `/api/v1/me/settings/security/sessions/<id>` | registered | Revoke one session (recent auth) |
| POST | `/api/v1/me/settings/security/sessions/revoke-others` | registered | Revoke all other sessions |
| GET | `/api/v1/me/settings/connected-accounts` | registered | Connected Google/GitHub view (configured/connected, no tokens) |
| DELETE | `/api/v1/me/settings/connected-accounts/<provider>` | registered | Disconnect provider (Better Auth unlink guards) |
| GET | `/api/v1/me/settings/security/events` | registered | Security activity (cursor, safe metadata) |
| GET | `/api/v1/me/settings/data/exports` | registered | List data exports |
| POST | `/api/v1/me/settings/data/exports` | registered | Request data export JSON/CSV (recent auth, bounded) |
| GET | `/api/v1/me/settings/data/exports/<id>/download` | registered | Download export (owner-only, no-store, expiring) |
| DELETE | `/api/v1/me/settings/data/exports/<id>` | registered | Delete export |
| POST | `/api/v1/me/settings/lifecycle/deactivate` | registered | Deactivate account (revokes all sessions) |
| POST | `/api/v1/me/settings/lifecycle/reactivate` | registered | Reactivate deactivated account |
| POST | `/api/v1/me/settings/lifecycle/deletion` | registered | Request account deletion (grace period) |
| POST | `/api/v1/me/settings/lifecycle/deletion/cancel` | registered | Cancel pending deletion |
| POST | `/api/v1/admin/account-deletions/process` | registered | Process due deletions (admin/operator) |
| GET | `/api/v1/notifications` | registered | In-app notifications (cursor, categories, unread count) |
| PATCH | `/api/v1/notifications/<id>` | registered | Mark notification read/unread (owner-scoped) |
| POST | `/api/v1/notifications/read-all` | registered | Mark all notifications read |

## B09 Curriculum Studio / LCMS (P28/P29)

Curriculum endpoints require a curriculum role assignment
(CURRICULUM_ADMIN/ARCHITECT, CONTENT_AUTHOR/REVIEWER/PUBLISHER) or platform
admin; learner and B03 reviewer roles grant nothing. Drafts are never
learner-visible; published lesson versions are immutable; answer keys and
private tests are never serialized to learners. Generation is a labelled
template simulation (no AI provider, B17), code execution is unavailable
(B16), and scheduled publishing is operator-processed (no worker yet).
Full docs: `docs/backend/B09/`.

| Method | Path | Access | Summary |
|---|---|---|---|
| GET | `/api/v1/curriculum/analytics` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/assets` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/assets` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/assets/:id` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/assets/:id/content` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/audit` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/bootstrap` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/courses` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/courses/:id` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/courses/:id` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/archive` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/duplicate` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/publish` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/reorder-modules` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/restore` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/courses/:id/unpublish` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/export` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/generate` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/generate/:id/import` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/import/commit` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/import/validate` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/modules/:id` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/archive` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/duplicate` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/publish` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/reorder-topics` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/restore` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/modules/:id/unpublish` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/paths` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/paths/:id` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/paths/:id` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/archive` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/courses` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/paths/:id/courses/:courseId` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/duplicate` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/publish` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/reorder-courses` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/restore` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/paths/:id/unpublish` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/prerequisites` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/prerequisites` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/prerequisites/:id` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/publications` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/resources` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/resources` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/resources/:id` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/reviews` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/reviews` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/reviews/:id/approve` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/reviews/:id/assign` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/reviews/:id/feedback` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/reviews/:id/request-changes` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/roles` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/roles` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/roles/:userId/:role` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/schedule` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/schedule` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/schedule/:id/cancel` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/schedule/process-due` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/topics/:id` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/archive` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/assessments` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/assessments` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/topics/:id/draft` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/draft` | curriculum role / learner | B09 curriculum |
| PATCH | `/api/v1/curriculum/topics/:id/draft` | curriculum role / learner | B09 curriculum |
| PUT | `/api/v1/curriculum/topics/:id/draft` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/duplicate` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/exercises` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/exercises` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/preview` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/publish` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/resources` | curriculum role / learner | B09 curriculum |
| DELETE | `/api/v1/curriculum/topics/:id/resources/:resourceId` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/restore` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/rollback` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/unpublish` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/validate` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/versions` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/versions` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/versions/:versionId` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/curriculum/topics/:id/versions/:versionId/compare/:otherId` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/curriculum/topics/:id/versions/:versionId/restore` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/learning/assessments/:id/attempts` | curriculum role / learner | B09 curriculum |
| POST | `/api/v1/learning/exercises/:id/attempts` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/learning/paths` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/learning/paths/:slug` | curriculum role / learner | B09 curriculum |
| GET | `/api/v1/learning/topics/:id` | curriculum role / learner | B09 curriculum |


## B10 Administration / Operations / RBAC / Moderation (P30/P31)

Server-side RBAC with the authoritative 5-role x 13-capability matrix
(SUPER_ADMIN / PLATFORM_ADMIN / MODERATOR / SUPPORT_AGENT / AUDITOR;
Limited/Authorized/Read/Approval semantics in
`docs/backend/B10/permission-matrix.md`). Deny-by-default `admin.*`
permissions; hiding UI is never authorization. High-risk actions
(content removal, permanent suspension, exports, sensitive config,
incidents, flags, privileged roles) require TOTP MFA + recent auth;
permanent suspension and exports also require dual-control approval by
a second admin. Every mutation needs a reason and writes to the
append-only, hash-chained audit log. No public admin signup: provision
with `pnpm --filter @aptiverse/api provision-admin` (env-driven, user
must already exist), then enrol TOTP.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/v1/reports` | user | Report target; deduped, rate-limited; volume never auto-enforces |
| GET | `/api/v1/reports/mine` | user | Own reports |
| GET/POST | `/api/v1/moderation-appeals[/eligible|/mine]` | user (incl. suspended) | Appeal enforcement; independent reviewer |
| POST/GET | `/api/v1/support/tickets[/mine]`, `POST /:id/messages` | user | Support tickets |
| GET | `/api/v1/platform/config` | public | Public config subset only |
| GET | `/api/v1/platform/flags/evaluate` | optional | Own-subject flag evaluation |
| GET | `/api/v1/platform/announcements` | optional | Audience-filtered |
| POST | `/api/v1/admin/reauth` | admin | Password verification for sensitive actions |
| GET | `/api/v1/admin/me|overview|analytics|bootstrap` | admin | Actor, actual counts, UTC series, P30 bootstrap |
| GET | `/api/v1/admin/users[/:id]` | admin | Field-filtered DTOs; never hashes/tokens |
| POST | `/api/v1/admin/users/:id/enforcement` | admin | Warning/restrict/suspend (reason+policy) |
| POST | `/api/v1/admin/enforcement/:id/reverse` | admin | Reverse/restore enforcement |
| POST | `/api/v1/admin/users/:id/sessions/revoke` | admin | Session revocation |
| GET | `/api/v1/admin/organizations[/:id]`, `/verifications` | admin | Org oversight; applications stay private |
| POST | `/api/v1/admin/organizations/:id/verification|suspension` | admin | RBAC + audit (B05 contract preserved) |
| GET | `/api/v1/admin/permissions|roles|role-assignments` | admin | Catalogue, matrix, roles, assignments |
| POST/PATCH | `/api/v1/admin/roles[/:id]`, `POST /role-assignments[/:id/revoke]` | super admin | MFA; no escalation/self-privilege; final super admin protected |
| GET | `/api/v1/admin/content|engineering|hiring|security-events` | admin | Read models |
| POST | `/api/v1/admin/content/removal`, `/evidence/:id/revoke` | admin | MFA; reversible |
| GET | `/api/v1/admin/moderation/policies|queue`, `/reports[/:id]` | admin | Taxonomy, queue, reporter redaction |
| POST/PATCH | `/api/v1/admin/moderation/cases[/from-report/:reportId|/:id|/:id/assign|/:id/reports|/:id/notes|/:id/evidence|/:id/decisions]`, `PATCH /moderation/notes/:id` | admin | P31 case workspace |
| GET/POST | `/api/v1/admin/appeals[/:id/assign|/:id/decide]` | admin | Moderator: assigned only |
| GET/POST | `/api/v1/admin/approvals[/:id/decide|/:id/cancel]` | admin | Dual control, immutable params, expiry |
| POST/GET | `/api/v1/admin/exports`, `GET /exports/:id/download` | admin | Approved, bounded, private, expiring CSV |
| GET/POST | `/api/v1/admin/health|jobs`, `POST /jobs/:key/run`, `POST /jobs/runs/:id/retry` | admin | Live probes; allowlisted jobs (no worker yet) |
| GET/PATCH | `/api/v1/admin/support/tickets[/:id]` | admin/support | Internal notes hidden from requester |
| GET | `/api/v1/admin/audit[/verify]` | admin/auditor | Append-only hash-chained audit |
| GET/PATCH/POST | `/api/v1/admin/config[/history|/:key/reset]` | admin | Typed config; secrets stay in env |
| GET/PATCH | `/api/v1/admin/feature-flags[/:key|/:key/history]` | admin | Backend-enforced flags |
| GET/POST/PATCH | `/api/v1/admin/announcements[/:id]` | admin | Draft/schedule/publish/archive |
| GET/POST/PATCH | `/api/v1/admin/incidents[/:id]` | admin | Incidents (MFA on write) |

Legacy `POST /api/v1/admin/reports/:id/decision` returns
`409 USE_CASE_DECISION`; `POST /api/v1/admin/jobs/:id/decision` returns
`409 USE_JOB_RUN`. Unavailable, not simulated: AI usage (B17), background
worker (operator-triggered allowlisted jobs), notification digest.


## Not implemented (501 stubs — do not build against these)

21 legacy modules are mounted after the real routes and return
`501 { "error": "NOT_IMPLEMENTED" }` for every handler:
ai, claims, cohorts, evidence (legacy paths), exercises,
files, home, integrations, internal, invitations, manage, me,
p, pages, papers, paths,
practice, resources (legacy paths), revisions,
submissions (legacy paths), tasks (legacy write paths), threads, topics,
workspaces. (The `auth` module is the real Better Auth handler, not a stub.)
Any `/api/v1/...` path not in the table above is either a 501 stub or
`404 NOT_FOUND` — it is not a supported API.

## Examples (PowerShell)

```powershell
# Public catalogue (API directly)
curl.exe http://localhost:4000/api/v1/tasks?q=react
curl.exe "http://localhost:4000/api/v1/resources?limit=20&offset=0"

# Sign in, keeping the session cookie, then call an authenticated endpoint
curl.exe -c cookies.txt -H "Content-Type: application/json" `
  -d '{"email":"alex@example.com","password":"correct-horse-8"}' `
  http://localhost:4000/api/auth/sign-in/email
curl.exe -b cookies.txt http://localhost:4000/api/v1/users/me
curl.exe -b cookies.txt -H "Content-Type: application/json" `
  -d '{"title":"Closures","tags":["javascript"]}' `
  http://localhost:4000/api/v1/notes

# Via the web origin (same-origin, as the browser does)
curl.exe -b cookies.txt http://localhost:3000/api/v1/dashboard
```


## B11 Help / Support / Policies / Status (P32/P30)

76 operations / 65 paths; see OpenAPI tag "Help & Support" and
`docs/backend/B11/api-reference.md`. Public help/policies/status are
free for guests (published/effective only). Tickets are private
(owner or guest recovery token). Publishing articles/policies requires
explicit Authorized permissions; policy publish also MFA + recent auth.
Seeded policies are legally unreviewed drafts — technical publication
is not legal approval.
