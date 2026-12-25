# B02 API Reference (projects/workspace)

Canonical spec: `docs/api/openapi.yaml` (76 paths / 89 operations; B02 adds
23 paths / 29 operations under tag **Projects**) and
`docs/api/api-reference.md` endpoint table. Contracts:
`packages/api-contracts` route builders, `packages/types` project view
types, `packages/validation` project schemas.

## Catalogue / public

| Endpoint | Access | Notes |
|---|---|---|
| `GET /api/v1/projects` | guest* | q/tab/category/level/mode/tech/skill/sort/page/limit; counts + meta; *mine/saved/completed need auth (401) |
| `GET /api/v1/projects/categories` | guest | facets |
| `GET /api/v1/projects/recommendations` | guest | deterministic + reasons |
| `POST /api/v1/projects/personal` | user | private project + template + enroll (201) |
| `GET /api/v1/projects/:id` | guest* | *private owner-only, else 404 |
| `GET /api/v1/projects/:id/workspace` | guest* | preview (zero progress, labelled) or own workspace |
| `GET /api/v1/projects/:id/milestones` | guest* | milestones + tasks |
| `GET /api/v1/projects/:id/resources` | guest* | curated resources |
| `POST/DELETE /api/v1/projects/:id/save` | user | 201 idempotent / unsave |
| `POST /api/v1/projects/:id/enroll` | user | 201 created / 200 existing; reactivates |

## Own projects / workspace

| Endpoint | Notes |
|---|---|
| `GET /api/v1/users/me/saved-projects` | own saved, paginated |
| `GET /api/v1/users/me/projects` | own enrollments + progress + counts |
| `GET/PATCH /api/v1/users/me/projects/:id` | own workspace (404 if not enrolled) / enrollment patch |
| `GET /api/v1/users/me/projects/:id/workspace` | own workspace |
| `GET /api/v1/users/me/projects/:id/progress` | `{progress, readiness, milestones}` |
| `GET /api/v1/users/me/projects/:id/activity` | timeline |
| `GET /api/v1/users/me/projects/:id/coach` | rule-based, labelled simulation |
| `PATCH /api/v1/users/me/projects/:id/tasks/:taskId` | task progress; 409 `PROJECT_LOCKED` |
| `GET/POST /api/v1/users/me/projects/:id/items` | workspace items |
| `PATCH/DELETE /api/v1/users/me/projects/:id/items/:itemId` | own only; DELETE 204 |
| `GET/PATCH/DELETE /api/v1/users/me/projects/:id/repository` | GitHub URL only; stats unavailable |
| `GET /api/v1/users/me/projects/:id/submission` | state/readiness/eligibility/evidence |
| `POST /api/v1/users/me/projects/:id/submission/revisions` | 201; 422 `NOT_ELIGIBLE` + `details.missing`; 409 `PROJECT_VERIFIED` |

Search: `GET /api/v1/search?type=project` (published public only),
suggestions and category facets include projects. Generic
`POST /api/v1/submissions/:id/revisions` rejects project submissions with
409 `PROJECT_SUBMISSION`.
