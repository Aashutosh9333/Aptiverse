# B01 Testing Report (24 Dec 2026, actually run)
Baseline (B00): unit 26, integration 34, e2e 5.
Final: unit 36/36, integration 45/45, e2e 9/9. Typecheck 8/8 turbo tasks,
lint clean, build 2/2 (api+web, solo), prisma validate OK, migrate status
up-to-date on dev + test DBs, seed ×2 idempotent (integration setup + manual).
New unit (10): normalization, sensitive-query guard, trending threshold,
range/tz bounds, tz date bucketing, achievement defs, shared schemas.
New integration (11): guest FTS+facets+hrefs+ranking, browse/type/sort/pagination
bounds, tech/categories, note privacy (owner/other/guest) + personal 401,
injection-shaped query inert, history intentional/private/delete/clear +
trending threshold + suggestions, analytics auth/range/tz validation,
activity idempotency across retries + overview/courses/quizzes/streak/time,
achievement unlock + idempotent re-evaluation, goals CRUD/progress/ownership/
learning-time-unavailable, contributions/skills exposure.
New e2e (4): P13 results/facets/future tabs/no-sample, Ctrl+K + arrow/Enter
suggestions, P14 guest sign-in state (no sample), mobile 390px no-overflow +
dark theme on both pages. E2E fulfils API at network layer; live API covered
by integration. P01–P12 regression: existing e2e 5/5 + integration suites pass.
Note: prisma migrate diff with the test DB as shadow reset its schema during
development; recovered non-destructively by baselining migrations 1–2 as
applied and deploying B01 (test DB only, no user data). Future diffs must use
a throwaway shadow database.
