# Seed / Migration Report

Migration additive + backfill (live→PUBLISHED). Seed: 5 courses
(javascript-essentials + web-foundations published, react/node/postgres
draft), PathCourse links for all 4 seeded paths (course reuse across
paths), 4 modules from existing topic labels, topics linked in place,
published lesson v1 + draft per JS topic, objectives/skills/prerequisite
chain, closures assessment v1 (3 questions) + exercise v1 (public/private
tests), MDN resource link. Attribution: non-login seed author user
(CONTENT_AUTHOR, no credential). Demo author/reviewer/publisher accounts +
roles only under opt-in SEED_DEMO_ACCOUNTS. Create-if-absent/upsert only;
seed ×2 idempotent; no enrollments/progress/attempts fabricated; author
edits never overwritten (path/topic seed updates are no-ops).
