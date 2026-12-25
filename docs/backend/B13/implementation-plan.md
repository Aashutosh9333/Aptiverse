# B13 Research — Implementation Plan

Verdict: **COMPLETE WITH MINOR ISSUES** (build-only; full regression
deferred to B18 per user instruction).

## Scope built
Canonical scholarly metadata + private per-user workspace under
`/api/v1/research`: catalogue/search, provider discovery and import
(Crossref, OpenAlex, arXiv, Semantic Scholar — official APIs only),
library, personal + B14-scoped collections, private PDF documents,
annotations, research notebook, citations (6 styles), bibliography
export (6 formats), reading progress, related papers, taxonomy/topics,
discussions (B12 reuse), analytics, admin restriction, global search
(B11 reuse), and B14 institution research wiring
(`GET /api/v1/institutions/:orgId/research`, `available: true`).

## Numbers
- 17 new models: 238 → **255 total**.
- Migration `20261229000000_b13_research` (additive).
- **55 operations** in the research module; OpenAPI **704 paths /
  864 operations**; remaining 501 stubs **43**.
- Seed: 5 real verified papers + 1 fictional demo paper (see
  seed-migration-report.md).

## Build order followed
Model-reuse audit → schema/migration → metadata normalization +
provider clients → discovery/import with dedupe → library/collections
→ documents/reader contract → annotations/notebook → citations/
bibliography → search/related/taxonomy → discussions/analytics →
privacy/security hardening → seed → OpenAPI → tests → docs.
Frontend-backend contract is in frontend-backend-mapping.md; the P13
frontend integration remains pending (documented limitation), while
the B14 P37/P38 research views are wired to the live endpoint.

## Checks (minimal, build-only)
`prisma validate`, API + web typecheck, ESLint on touched files,
fresh migrate + seed ×2, unit **23/23**, integration **24/24**
(fixture providers; no live provider smoke in CI). Full regression
after B18. Not production, not deployed.
