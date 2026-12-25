# B13 Research — Completion Report

Verdict: **COMPLETE WITH MINOR ISSUES** (minor = documented
production limitations + deferred full regression). Build-only;
full regression after **B18** per user instruction. **Not
production, not deployed.**

## Delivered
- API `apps/api/src/modules/research/` (core/providers/service/
  routes/seed-data): **55 operations** — catalogue/FTS search,
  provider discovery + import preview/confirm with exact-reuse /
  fuzzy-flagged dedupe, bulk BibTeX/RIS, library, personal + scoped
  collections, owner-private PDF documents, annotations, notebook
  with revision conflict, citations (6 styles, `missingFields`),
  bibliography (6 formats, formula-safe CSV), reading progress,
  related papers, taxonomy, B12 discussions, analytics, admin
  restriction, B11 global search.
- DB: **+17 models (238 → 255)**, migration
  `20261229000000_b13_research` (additive; CHECKs; FTS + trigram;
  append-only notebook revisions).
- Providers: Crossref/OpenAlex/arXiv/Semantic Scholar, official
  APIs only, env config, pacing/timeouts/retries/cache, honest
  typed errors, attribution. Citation.js evaluated, not adopted.
- OA from evidence only; no paywall bypass; full text never
  fetched or seeded.
- Seed: 5 real verified papers + 1 fictional demo paper (no fake
  DOI, abstracts empty), 6 topics, personal/institution/cohort
  collections; seed ×2 stable.
- OpenAPI: **704 paths / 864 operations**; remaining 501 stubs **43**.
- Frontend reader: pdfjs-dist 4.10.38 (Apache-2.0), lazy worker,
  PDF scripting disabled.

## B14 wiring
`GET /api/v1/institutions/:orgId/research` returns
`available: true` with `hasResearchCapability`,
`canCoordinateResearch`, `canManageResearch` and scope-visible
metadata-only collections; scoped create/list via
`/api/v1/research/collections` (INSTITUTION/COHORT/DEPARTMENT,
`institution.research.manage`). P37/P38 research views are wired to
this contract (real list/empty states, create-collection dialog for
managers, papers link to `/research/[paperId]`); guest demo sample
data remains labelled and unchanged, authenticated users see no
sample research data.

## Checks actually run (minimal, build-only)
`prisma validate`; API + web typecheck; ESLint touched files; fresh
migrate + seed ×2; unit **23/23**; integration **24/24** with
fixture providers; **no live provider smoke**. Full regression
deferred to B18.

## Limitations
Single-instance provider cache/pacing/rate limits; local document
storage; PDF page count is an estimate; author dedupe is ORCID or
normalized name (same-name people can merge); hand citation
formatters (six styles, not full CSL); catalogue relevance re-sorts
the current page; P13 frontend integration pending.

## Deployment requirements (before production)
Persistent/object storage + malware scanning for PDFs; shared
cache/limiter for multi-instance (arXiv pacing is per operator);
provider env keys (`OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`,
`CROSSREF_MAILTO`) on the host; production DB + secrets; post-B18
full regression + live provider smoke; P13 frontend completion.
No ZIP unless the user asks.
