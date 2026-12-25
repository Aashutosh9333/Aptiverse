# Testing Report

## Checks actually run (builder-verified)
- `prisma validate` — PASS.
- `prisma generate` — PASS.
- Migration `20261228000000_b14_institutions` fresh deploy — PASS.
- API typecheck — PASS. Web typecheck — PASS.
- ESLint (education/institutions scope) — PASS.
- Unit tests — **27/27 PASS** (pure core: role matrix/rank, cohort transitions, gradebook math incl. missing/excused/uncategorized normalization, attendance formula, submission-window/late policy, bulk CSV parse/validation, ICS export).
- Integration tests — **16/16 PASS** (tenant isolation 404/403, scoped authorization, final-owner protection, invitation lifecycle, bulk preview/commit, grade release confidentiality, attendance, completion, gated research response).
- Seed run twice — PASS both (idempotent demo data).

## Scope honesty
This is **build-only verification**. Full platform regression across B00–B14 was **deferred to B18** by plan and was not run for B14; no claim is made that every pre-existing surface was re-verified against the B14 schema changes (additive migration + targeted checks are the mitigation, not a substitute). No production deployment, load test, or external security audit was performed. Frontend verification covers P37/P38 real-API wiring with labelled guest demo preview; surfaces without backend contracts are gated empty by design and were not tested as features.

## Known test-relevant notes
- OpenAPI platform total 662 paths / 809 operations includes a pre-existing duplicate `/notifications` key (not introduced by B14; B14 adds 108 ops / 78 paths).
- Permission count: `core.ts` defines 43 `institution.*` permissions vs 41 in the builder summary — flagged for reconciliation; tests pass against the code as-is.
