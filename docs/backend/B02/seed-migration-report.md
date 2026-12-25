# B02 Seed Migration Report

## What moved

The 9 P15 prototype sample projects became published public **reference
content** in PostgreSQL with stable slug ids (`task-platform`,
`portfolio-site`, `auth-service`, `ecommerce`, `chat-app`, `finance-dash`,
`url-shortener`, `cicd`, `ai-docs`), preserving titles, summaries,
categories, levels, modes, technologies, estimated-hour ranges and
advertised milestone counts. `task-platform` preserves the exact P16
milestone titles/counts and current-milestone tasks (10 milestones,
59 tasks). Other projects received authored milestones/tasks matching their
advertised counts, plus skills/prerequisites, functional/non-functional
requirements, architecture layers/facts and resources (linked to existing
curated `Resource` rows by URL where applicable).

Content honesty fixes during migration:
- E-commerce explicitly test-mode/simulated checkout, never real charges.
- AI docs explicitly requires citations + provider cost/privacy docs.
- Invented P16 numbers (6/10 milestones, 14h25m, GitHub stats, 2/6 tasks,
  4/8 checks) were **not** migrated — they were demo state, not content.

## Reference vs demo seed

- Reference seed (always): projects/technologies/skills/milestones/tasks/
  resources, idempotent upserts by stable id. No demo enrollments, progress,
  submissions or evidence are seeded.
- Demo accounts remain behind the existing env-gated seed flag; B02 adds
  none.

## Verification (24 Dec 2026, test DB)

Seed run twice consecutively; both runs reported 9 projects,
76 milestones, 257 tasks (idempotent), existing seed output unchanged
(4 paths, 5 topics, 12 resources, 5 contribution tasks). Integration suite
asserts stable catalogue counts.
