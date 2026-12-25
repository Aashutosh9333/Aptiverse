# API Reference (B14)

Authoritative machine-readable contract: `docs/api/openapi.yaml`, tag `Institutions` — **108 operations / 78 paths** added by B14 (platform total at doc time: 662 paths / 809 operations; a pre-existing duplicate `/notifications` key in OpenAPI is noted and not a B14 introduction). Remaining 501 stubs platform-wide are untouched by B14. This file is the human index; `frontend-backend-mapping.md` maps surfaces to endpoints.

## Conventions
Base `/api/v1`; session-cookie auth on every operation; bare named-key JSON (`{ item }`, `{ items, meta }`), no success wrapper; errors `{ success:false, error:"CODE", message }`. Non-member → 404; insufficient scope → 403 `PERMISSION_DENIED`.

## Endpoint groups
- **Institutions**: `POST /institutions`, `GET /users/me/institutions`, `GET/PATCH /institutions/:orgId`, `GET .../overview`, `GET/PATCH .../settings`, `GET .../roles`.
- **Verification**: `POST .../verification-request`, `GET .../verification`, `POST /admin/institutions/:orgId/verification-decision` (platform permission).
- **Members/invitations/bulk**: `GET .../members`, `PATCH/DELETE .../members/:memberId`, `POST/GET .../invitations`, `POST /institution-invitations/:token/accept`, `POST /institution-invitations/:invitationId/revoke`, `POST .../bulk-enrollment/preview|commit`.
- **Structure/cohorts/roster**: CRUD `departments|programs|terms`, cohort CRUD + `transition|archive`, `GET /cohorts/:cohortId`, roster `GET/POST/PATCH/DELETE /cohorts/:cohortId/members`.
- **Curriculum/progress**: CRUD `/cohorts/:cohortId/curriculum`; `GET .../progress`, `.../students/:studentId/progress`, `GET /users/me/academic-progress`.
- **Assignments/submissions**: cohort assignment list/create, `GET/PATCH /academic-assignments/:id`, `publish|close`, submissions create/list, `GET /academic-submissions/:id`, `POST .../revisions`.
- **Gradebook**: `GET .../gradebook`, `.../gradebook/students/:studentId`, categories CRUD, `PUT /academic-submissions/:id/grade`, `POST /academic-grades/:id/release|revise`, `GET /academic-grades/:id/history`, `GET .../gradebook/export.csv`.
- **Attendance/calendar**: sessions list/create, `PUT /attendance-sessions/:id/records`, cohort/student attendance reads; `GET .../calendar`, `.../calendar.ics`, event CRUD (cohort + institution).
- **Communication/resources**: announcements CRUD, `GET/POST .../discussions`, `POST .../conversation`, institution/cohort resource shelves.
- **Completion/analytics/audit/roles**: eligibility/issue/revoke/own-records, institution/cohort analytics, `reports/:kind`, `GET .../audit`, role-assignment create/delete.
- **Research (B13 wired)**: `GET /institutions/:orgId/research` → `available:true` + visible scoped collections; see research-integration.md.
