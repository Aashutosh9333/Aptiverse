# Seed / Demo Migration Report
Classification of P13/P14 sample data:
- Search sample index (12 rows): replaced by real seeded entities
  (4 paths, 5 topics, 12 resources, 5 tasks). Resource technology tags added to
  the seed (real values: React, JavaScript, TypeScript, PostgreSQL, …) so tech
  filters/facets are truthful. Sample tab counts/suggestions deleted.
- Progress sample metrics/paths/skills/goals/milestones/activity/hours: deleted,
  not migrated — per-user analytics cannot be seeded honestly. No fake % anywhere.
- Seed remains idempotent (verified: seed ×2 in integration global setup + manual ×2).
- Backfill: seed runs backfillLearningActivity (enrollments, completed lessons,
  quizzes, saved resources, resource submissions, claims, revisions, evidence)
  with deterministic idempotency keys + achievement evaluation. Dev DB at B01
  time had 0 such rows; test DB backfill exercised via integration seed runs.
- Demo accounts unchanged (opt-in, env password, dev only).
