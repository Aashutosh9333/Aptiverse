# B14 Frontend ↔ Backend Mapping (Institutions / Cohorts)

Backend only in this slice; `apps/web` was not touched. All endpoints
are `/api/v1`, session-cookie auth (`requireAuth`), bare named-key JSON
(`{ item }`, `{ items, meta }`) matching the B12 community / B05-B06
organizations convention — there is no `{ success, data }` wrapper on
success; errors are `{ success: false, error: "CODE", message }`.
108 operations / 78 paths; full list in `docs/api/openapi.yaml`
(tag `Institutions`).

## Surface map

| Frontend surface | Endpoints |
|---|---|
| Create institution | `POST /institutions` (atomic org+profile+owner), `GET /users/me/institutions` |
| Institution home/settings | `GET/PATCH /institutions/:orgId`, `GET /institutions/:orgId/overview`, `GET/PATCH /institutions/:orgId/settings`, `GET /institutions/:orgId/roles` |
| Verification | `POST /institutions/:orgId/verification-request`, `GET /institutions/:orgId/verification`; platform decision `POST /admin/institutions/:orgId/verification-decision` (B10 perm, no self-verify) |
| Members | `GET /institutions/:orgId/members` (role/departmentId/search/status filters, pagination; emails only with members.manage), `PATCH/DELETE /institutions/:orgId/members/:memberId` (role, suspend, remove, restore) |
| Invitations | `POST/GET /institutions/:orgId/invitations`, `POST /institution-invitations/:token/accept`, `POST /institution-invitations/:invitationId/revoke` |
| Bulk enrollment | `POST /institutions/:orgId/bulk-enrollment/preview` + `/commit` (CSV text or JSON rows; invitations only, no accounts/passwords; per-row errors) |
| Structure | CRUD `departments`, `programs`, `terms` under `/institutions/:orgId/...` (DELETE archives) |
| Cohorts | `GET/POST /institutions/:orgId/cohorts`, `GET/PATCH .../cohorts/:cohortId`, `POST .../transition`, `POST .../archive`, compat `GET /cohorts/:cohortId` |
| Roster | `GET/POST/PATCH/DELETE /cohorts/:cohortId/members` (capacity enforced in transaction; transfer via `transferToCohortId`, withdraw/complete via status) |
| Curriculum | `GET/POST/PATCH/DELETE /cohorts/:cohortId/curriculum` (kind LEARNING_PATH/COURSE/TOPIC/PROJECT/RESOURCE/QUIZ + refId; title snapshot) |
| Progress | `GET /cohorts/:cohortId/progress`, `GET /cohorts/:cohortId/students/:studentId/progress`, `GET /users/me/academic-progress` (real Enrollment/TopicProgress/QuizAttempt/ProjectEnrollment) |
| Assignments | `GET/POST /cohorts/:cohortId/assignments`, `GET/PATCH /academic-assignments/:id`, `POST .../publish`, `POST .../close` |
| Submissions | `POST/GET /academic-assignments/:id/submissions`, `GET /academic-submissions/:id`, `POST /academic-submissions/:id/revisions` (immutable revisions, late policy enforced) |
| Gradebook | `GET /cohorts/:cohortId/gradebook`, `GET .../gradebook/students/:studentId`, categories CRUD `.../gradebook/categories`, `PUT /academic-submissions/:id/grade`, `POST /academic-grades/:id/release`, `POST /academic-grades/:id/revise`, `GET /academic-grades/:id/history`, `GET .../gradebook/export.csv` |
| Attendance | `GET/POST /cohorts/:cohortId/attendance/sessions`, `PUT /attendance-sessions/:id/records` (bulk), `GET /cohorts/:cohortId/attendance`, `GET /cohorts/:cohortId/students/:studentId/attendance` |
| Calendar | `GET /cohorts/:cohortId/calendar` (events + deadlines + sessions), `GET /cohorts/:cohortId/calendar.ics`, CRUD `/cohorts/:cohortId/events`, institution events `GET/POST /institutions/:orgId/events` |
| Announcements | CRUD `/cohorts/:cohortId/announcements` (pin via PATCH `pinned`) |
| Discussions | `GET/POST /cohorts/:cohortId/discussions` (cohort-private threads; replies/votes via existing community thread endpoints) |
| Resources | `GET/POST/DELETE /institutions/:orgId/resources`, `GET/POST/DELETE /cohorts/:cohortId/resources` (links catalogue Resource rows) |
| Research | `GET /institutions/:orgId/research` → `available: true` + scoped B13 collections (metadata only); manage via `/research/collections` (see research-integration.md) |
| Messaging | `POST /cohorts/:cohortId/conversation` (idempotent; then B07 messaging endpoints) |
| Completion | `GET /cohorts/:cohortId/completion/eligibility`, `POST /cohorts/:cohortId/completion/issue`, `POST /academic-completion/:id/revoke`, `GET /users/me/completion-records` |
| Analytics/reports | `GET /institutions/:orgId/analytics`, `GET /cohorts/:cohortId/analytics`, `GET /institutions/:orgId/reports/:kind?format=csv\|json&cohortId=` |
| Audit/roles | `GET /institutions/:orgId/audit`, `POST/DELETE /institutions/:orgId/role-assignments[/:assignmentId]` |

## Contract notes for the frontend child

- `myRole`, `myCohortRoles`, `permissions` ride on institution DTOs;
  `GET /institutions/:orgId/roles` returns the full 11-role matrix.
  Hiding UI is never authorization — every endpoint re-checks scope.
- Non-members get 404 (indistinguishable); members with insufficient
  scope get 403 `PERMISSION_DENIED`. Students only see cohorts they
  belong to.
- Grade confidentiality: student gradebook/assignment views expose
  points/feedback only for `RELEASED` grades; unreleased cells report
  status with `pointsAwarded: null`. Notifications never carry grades.
- Grade math: weighted categories normalized over counted categories;
  UNGRADED/SUBMITTED/EXCUSED never zero; MISSING counts zero only when
  `missingGradePolicy: "zero"` and past due. Attendance percent =
  (present + 0.5·late) / (present + absent + late); excused excluded.
- Invite links are returned once (`inviteLink`); email delivery is not
  configured (same honesty rule as B06). Accept path:
  `/institutions/invite?token=...` is the suggested frontend route.
- Notification hrefs point at `/institutions/:orgId/...` paths the
  frontend child should implement or remap.
- Analytics responses include `definitions` and `smallGroup` flags;
  do not render small-group averages as individual-identifying data.
- Research UI must stay gated until B13: `RESEARCH_COORDINATOR` role
  exists for staffing, but no research data/endpoints exist.
