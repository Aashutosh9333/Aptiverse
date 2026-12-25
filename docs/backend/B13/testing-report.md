# B13 Research — Testing Report

Build-only minimal checks per user instruction; full regression
deferred to **B18**. Results below are exactly what was run.

## Checks run
- `prisma validate` PASS.
- API typecheck PASS; web typecheck PASS.
- ESLint on touched files PASS.
- Fresh migrate (all migrations incl. `20261229000000_b13_research`)
  + seed ×2 PASS (idempotent; 5 real + 1 fictional demo paper).
- Unit **23/23** PASS (normalization, dedupe, OA classification,
  citation/bibliography formatters, attention calculator; provider
  fetch mocked).
- Integration **24/24** PASS against fixture providers
  (`tests/integration/provider-fixtures.ts` via `*_API_BASE_URL`
  overrides) — import preview/confirm dedupe (exact reuse, fuzzy
  flagged), collections incl. B14 institution wiring
  (`available: true`, outsider 404, student scoped-create 403),
  documents owner-only, notebook revision conflict, citations/
  bibliography, search/related, admin restriction.

## Not run
- **No live provider smoke** in CI (manual steps in
  frontend-backend-mapping.md).
- Full unit/integration suites, e2e, production build — deferred to
  the post-B18 regression. B13 is not claimed fully verified until
  that passes.
