# B02 Testing Report (24 Dec 2026)

Actual counts from full runs in this session (not B01 numbers):

| Suite | Result | Notes |
|---|---|---|
| Unit `pnpm test` | **55 passed** (5 files) | B01 36 + B02 19 (`tests/unit/b02-projects.test.ts`) |
| Integration `pnpm test:integration` | **56 passed** (7 files) | B01 45 + B02 11 (`tests/integration/b02-projects.test.ts`), real API + test DB, global setup migrate-deploys + seeds twice |
| E2E `pnpm test:e2e` | **14 passed** | 9 existing (prototype/B01, P13 Projects-tab expectation updated) + 5 B02 journeys A–E |
| Lint `pnpm lint` | pass | |
| Typecheck `pnpm typecheck` | pass (8 tasks) | web + api + packages |
| Prisma validate | pass | 41 models |
| Build `pnpm build` | pass (solo, final) | Next production build, all routes |

## B02 unit (19)
Progress maths (required-only, optional never blocks, 0-required=0%),
milestone status, 8 readiness checks (tests/repo/summary gates),
recommendation scoring + reasons + enrolled penalty, enrollment
transitions (completed server-only), GitHub URL validation (scheme/host/
shape/credentials), coach states, shared Zod contracts (catalogue defaults,
revision GitHub refine, closed enums), slugify, achievements exist.

## B02 integration (11)
Guest catalogue/counts/personal-tab 401; server search/filters/sort/
pagination/facets; detail/milestones/resources/guest preview; save/unsave
owner-scoping; duplicate-safe enroll + transitions + cross-user 404;
task progress → milestone/activity + foreign-task 404; workspace items
CRUD/ownership/URL validation + repository validation; personal project
privacy (guest/other/search/catalogue exclusion); search `type=project` +
suggestions; full submission cycle (422 NOT_ELIGIBLE → complete → submit →
progress lock → generic-endpoint bypass 409 → learner 403 → changes-
requested → revision 2 immutable → accept → EVD-PRJ evidence exactly once
in DB → enrollment completed/verified → resubmit 409); seed count stability.

Defects found by tests and fixed (not assertion-weakened):
- `/users/me/projects/:id*` reads returned preview for not-enrolled users
  → `ownWorkspace` guard returns 404.
- `submissionState.progress` lacked verified/submissionStatus/evidenceId
  → enriched in adapter.
- Shared revision schema did not enforce GitHub URL → `githubRepoUrlSchema`
  refine added (service check retained).

## B02 e2e journeys (`tests/e2e/b02-projects.spec.ts`, network-fulfilled API per B01 pattern; live API covered by integration)
- A: P15 guest catalogue real-shaped projects/counts/guest label/reasons,
  no invented "64 projects".
- B: P16 guest preview zero-progress labelled, Sign In to Start, no sample
  numbers, recorded-time unavailable.
- C: enrolled task toggle persists through mutation + invalidation.
- D: submit dialog collects repository/deployment/README/summary.
- E: P15+P16 mobile (390px) + dark, no horizontal overflow.

## Regression
P01–P14 covered by existing unit/integration/e2e suites above (all green),
including B01 search/analytics and contribution workflow.
