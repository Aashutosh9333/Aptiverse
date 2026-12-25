# B03 Seed & Migration Report

Migration `20261224300000_b03_review_engine` (additive, non-destructive):
10 new tables, columns on `ReviewFeedback`/`SkillEvidence`/`Notification`,
check constraints, partial unique active-assignment index, queue indexes,
rubric v1 reference rows (2 rubrics, 2 versions, 24 criteria), and backfill:
one cycle per pre-B03 submission revision in submitted/under-review/decided
state (status/outcome mapped from the submission), existing evidence linked
to its accepted cycle, existing feedback linked to its cycle as published.
In-flight work is left PENDING — no reviewer is invented.

Seed (`prisma/seed.ts`) calls `ensureAllRubrics` idempotently: create-if-absent
only, never overwrites published criteria, safe to re-run (verified: seed ×2
in integration setup; counts stay 2/2/24). Demo accounts unchanged: opt-in
via `SEED_DEMO_ACCOUNTS` + env password, nothing hardcoded. Demo mode
(signed-out) remains local labelled sample state and never writes review rows.
