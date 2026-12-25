# B02 Architecture — Project Management & Workspace (P15/P16)

Follows `docs/backend/B00/module-development-standard.md`:
Route → middleware → thin handler → service/business rules → Prisma.
Typed errors from `shared/errors`, Zod validation, ownership-scoped queries,
transactions for multi-write invariants, unique constraints as race backstop.

## Modules

| Piece | Location | Responsibility |
|---|---|---|
| Projects service | `apps/api/src/modules/projects/service.ts` | Catalogue, enrollment, workspace, progress/readiness, items, repository, recommendations, coach, personal projects. Pure rule helpers exported for unit tests (`computeProgress`, `readinessChecks`, `recommendationScore`, `coachSuggestions`, `enrollmentTransitionAllowed`, `isGithubRepoUrl`). |
| Review adapter | `apps/api/src/modules/projects/review-adapter.ts` | **B03 boundary.** Project submission/revision/eligibility + `applyProjectDecision(tx, …)` called inside the existing reviewer-decision transaction. |
| Routes | `apps/api/src/modules/projects/routes.ts` | Thin handlers, rate limits (search limiter for catalogue reads, sensitive limiter for writes), `ownWorkspace` guard for `/users/me/projects/:id*` reads. |
| Catalogue seed data | `apps/api/src/modules/projects/catalogue-seed-data.ts` | 9 reference projects + personal template; consumed idempotently by `prisma/seed.ts`. |
| Search registry | `apps/api/src/modules/search/service.ts` | `project` FTS branch (published public only), suggestions, facets. |
| Activity | `apps/api/src/modules/activity/service.ts` | Project activity types + 2 deterministic achievements (not evidence). |
| Phase2 decision | `apps/api/src/modules/phase2/routes.ts` | Existing review decision; creates evidence with `projectId` or `taskId`, calls adapter in same transaction; generic revision endpoint rejects project submissions. |

Mounted in `apps/api/src/app.ts` after phase2, before search and legacy
501 stubs (single mount).

## State ownership (frontend)

- TanStack Query: all server state (catalogue, categories, my projects,
  workspace). Mutations invalidate `["project-workspace", id]`,
  `["projects"]`, `["my-projects"]` so P15/P16/dashboard stay consistent.
- Zustand: UI state + guest device-local saved project ids (labelled
  device-only; never presented as account data).
- No silent sample fallback anywhere in P15/P16; guests get labelled
  preview/empty states from the real API.

## Key flows

1. **Catalogue** — guest-first; published public + own private when signed
   in; server search/filters/sort/pagination; deterministic recommendations
   with reasons.
2. **Enroll** — duplicate-safe (unique `(userId, projectId)`), initial
   task-progress rows in the same transaction, paused/archived reactivates
   preserving progress.
3. **Workspace** — server progress = completed required / total required;
   milestone complete only when all its required tasks complete; custom
   tasks excluded; readiness = 8 server checks; 100% ≠ verified evidence.
4. **Submission** — eligibility enforced server-side against candidate
   URLs/summary; first submission creates `SUB-PRJ-…` in the shared
   `Submission` table; revisions immutable append; progress locks while
   submitted/under-review/accepted, unlocks on changes-requested.
5. **Review/evidence** — existing reviewer workflow (role gate, self-review
   ban, 10/10 criteria, feedback required); acceptance transaction issues
   `EVD-PRJ-…` evidence exactly once (unique `submissionId`), completes +
   verifies enrollment, notifies, records activity.

## B03 boundary

B03 unifies the review engine. Replacement points are exactly:
`review-adapter.ts` internals and the `applyProjectDecision` call site in
phase2 decision handler. Project HTTP APIs, submission ids, evidence shape
and frontend contracts must not change. B02 deliberately does not simulate
review or create a competing engine.
