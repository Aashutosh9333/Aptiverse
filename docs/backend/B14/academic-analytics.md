# Academic Analytics

## Endpoints
- `GET /institutions/:orgId/analytics` — institution-level aggregates.
- `GET /cohorts/:cohortId/analytics` — cohort-level aggregates.
- `GET /institutions/:orgId/reports/:kind?format=csv|json&cohortId=` — exportable reports.
- Gradebook CSV: `GET /cohorts/:cohortId/gradebook/export.csv`.

Reads require `institution.analytics.read` in scope (director, department head, program coordinator, instructor); exports additionally require `institution.reports.export` (not instructors) and are audited.

## Definitions travel with the data
Analytics responses include `definitions` (how each metric is calculated — grade percent over counted cells only, attendance `(P+0.5L)/(P+A+L)` with excused excluded, progress from real enrollment/topic/quiz/project rows) and `smallGroup` flags. The frontend must not render small-group averages in a way that identifies individuals; groups below `smallGroupThreshold` (default 5) are flagged for suppression/aggregation in presentation.

## No invented metrics
Analytics aggregate only recorded academic data. There is no engagement scoring, at-risk prediction, benchmarking against other institutions, or cross-tenant comparison in B14 — cross-tenant analytics would breach the isolation model and are not computed. Empty cohorts return empty/null aggregates, not zeros dressed as results.

## Surfaces without contracts
Projects/teams, quiz-assessment UI analytics, reviews, career/placements/skills, and support-plan analytics have no B14 backend contract; the frontend renders gated empty states for these. They must not be filled with sample charts for authenticated users.
