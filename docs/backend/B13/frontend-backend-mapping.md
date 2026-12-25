# B13 Research — Frontend ↔ Backend Mapping

Backend-only build; `apps/web` untouched. Base: `/api/v1/research`.
Conventions match prior modules: `{ success, item|items, pagination? }`,
errors `{ success:false, error, message, requestId }`, session cookie
auth, anonymous users may read public metadata only and are blocked
from workspace writes (`requireFullAccount`).

## Privacy contract (non-negotiable)
- `ResearchPaper` is canonical shared **metadata**. Private workspace
  rows (library, documents, annotations, notebook, saved citations)
  are per-user and never returned to anyone else.
- Collections (personal or B14-scoped, public or member-visible) expose
  metadata only. Global search indexes published metadata only.
- Restricted papers (`status: "restricted"`, admin action) vanish from
  catalogue, detail, search, collections and related for non-admins;
  the owner's library row still exists.
- Uploaded PDFs are owner-private, served only via the download
  endpoint with safe headers; bytes never enter Postgres.

## Surface → endpoint

| Surface | Endpoint(s) |
|---|---|
| Catalogue browse/search | `GET /papers?q=&oaStatus=&type=&yearFrom=&yearTo=&topic=&author=&sort=&page=&pageSize=` (FTS + trigram) |
| Paper detail | `GET /papers/:id` (+ `workspace` block for owner); legacy `GET /papers/:id` at `/api/v1/papers/:id` |
| Provider status | `GET /providers` (mode/configured flags, attribution; no secrets) |
| External discovery | `GET /discover?provider=crossref\|openalex\|arxiv\|semantic-scholar&q=&limit=&yearFrom=&yearTo=&openAccessOnly=` — labelled `source`, `persisted:false`, `existingPaperId` when already canonical |
| Import preview | `POST /import/preview` — exactly one of `doi`, `arxivId`, `providerId`+`provider`, `url` (allowlisted hosts only: doi.org, dx.doi.org, arxiv.org, www.arxiv.org, openalex.org, semanticscholar.org, www.semanticscholar.org; URL parsed, **never fetched**), `manual`, `bibtex`, `ris`. Returns normalized paper + `duplicate` match |
| Import confirm | `POST /import/confirm` `{ paper, reusePaperId?, addToLibrary?, collectionId? }` |
| Bulk import | `POST /import/bibtex`, `POST /import/ris` `{ text, mode: "preview"\|"commit", addToLibrary? }` ≤100 records / 1 MB, per-record `items` + `errors` |
| Library | `GET /library` (status/favorite/tag/q), `GET /library/recent`, `GET /library/completed`, `POST /library`, `PATCH /library/:paperId`, `PATCH /library/:paperId/progress`, `DELETE /library/:paperId` |
| Collections | `GET/POST /collections`, `GET/PATCH/DELETE /collections/:id`, `GET /collections/public/:id`, `POST /collections/:id/items`, `DELETE /collections/:id/items/:paperId`, `PUT /collections/:id/items/reorder` (exact id set) |
| Documents | `POST /papers/:id/documents` (raw PDF body, `x-file-name` header, `%PDF-` signature, size cap, SHA-256, versioned), `GET /papers/:id/documents`, `GET /documents/:id`, `GET /documents/:id/download` (owner only), `DELETE /documents/:id` |
| Annotations | `POST /papers/:id/annotations` (legacy `POST /api/v1/papers/:id/annotations`), `GET /papers/:id/annotations?page=&kind=&color=&q=`, `GET /annotations/search?q=`, `PATCH/DELETE /annotations/:id` |
| Notebook | `GET /papers/:id/notebook`, `PUT /papers/:id/notebook` `{ markdown, revision }`, `GET /papers/:id/notebook/revisions`, `GET /papers/:id/notebook/export` |
| Citations | `GET /papers/:id/citation?style=apa\|mla\|chicago\|ieee\|harvard\|vancouver&locator=`, `POST /citations`, `GET /citations` |
| Bibliography | `POST /bibliography` `{ paperIds xor collectionId, format: bibtex\|ris\|csl-json\|text\|markdown\|csv, style? }` → JSON `{ format, style, count, contentType, content }`; CSV is formula-safe |
| Related / topics | `GET /papers/:id/related`, `GET /topics`, `POST/DELETE /topics/:slug/follow` |
| Discussion | `POST /papers/:id/discussion`, `GET /papers/:id/discussions` (B12 threads, public metadata only) |
| Save as resource | `POST /papers/:id/save-resource` (B01 Resource + SavedResource) |
| Report | `POST /papers/:id/report` (B10 ContentReport, `targetType: "research_paper"`) |
| Analytics | `GET /me/analytics` (own workspace counts + recent activity) |
| Admin | `PATCH /api/v1/admin/research/papers/:id` (legacy `PATCH /api/v1/papers/:id`) — `admin.content.remove`, reason required, audited |
| Institution research | `GET /api/v1/institutions/:orgId/research` — see `docs/backend/B14/research-integration.md` |
| Global search | `GET /api/v1/search?type=research_paper` — published metadata only |

## Dedupe contract
Exact identifier match (DOI/arXiv/OpenAlex/S2/PMID/ISBN/URL, normalized)
auto-reuses the canonical paper on confirm. Fuzzy match (near-identical
title + year ±1 + same first-author family) is **flagged in preview and
never auto-merged** — the client must pass `reusePaperId` explicitly or
a new canonical paper is created. Title alone is never identical.
Reuse fills missing metadata only; existing/curated values win.

## Notebook conflict contract
`PUT` requires the current `revision`. A stale save returns
`409 NOTEBOOK_REVISION_CONFLICT` with the current revision; revisions
are append-only (DB trigger) and listed newest-first.

## Providers
Crossref (DOI), OpenAlex (discovery), arXiv, Semantic Scholar — official
APIs only; no Google Scholar/publisher scraping; no full-text fetching
(access locations are links). Per-provider serialized pacing
(Crossref/OpenAlex 120 ms, arXiv 3.1 s per arXiv's terms, S2 1.05 s),
10 s timeout (configurable), ≤3 attempts on 429/5xx/network honouring
Retry-After (capped 5 s), Zod-validated responses, in-memory 10-minute
TTL cache (single-instance; see limitations). Honest typed errors:
`PROVIDER_NOT_FOUND` 404, `PROVIDER_RATE_LIMITED` 429,
`PROVIDER_UNAVAILABLE`/`PROVIDER_BAD_RESPONSE` 503. Attribution strings
ship in `/providers` and `/discover` responses (incl. arXiv's required
thank-you line). Citation counts are provider-specific and always
labelled with source + retrieved-at.

Env (all optional): `CROSSREF_MAILTO` (polite pool),
`OPENALEX_API_KEY` (free key; since Feb 2026 OpenAlex ignores legacy
`mailto` — `OPENALEX_MAILTO` accepted but unused), `SEMANTIC_SCHOLAR_API_KEY`,
`*_API_BASE_URL` overrides (mirror/test-fixture seam only),
`RESEARCH_PROVIDER_TIMEOUT_MS`, `RESEARCH_DOCUMENT_MAX_BYTES`.

## Attention calculator
Pure function in `apps/api/src/modules/research/core.ts`
(`softmax(QKᵀ/√d_k)V`, shape/mask/finiteness validated, unit-tested).
Frontend-owned tool; it may mirror this implementation or validate
against these semantics. No endpoint — nothing to persist.

## Tests / live smoke
Tests never call live providers: unit tests mock fetch; integration
tests point `*_API_BASE_URL` at a local fixture server
(`tests/integration/provider-fixtures.ts`). Optional manual live smoke:
set the env vars above on a dev instance and call
`GET /research/discover?provider=openalex&q=attention` and
`POST /research/import/preview {"doi":"10.1038/nature14539"}` with a
real session — not part of CI.

## Limitations
- Provider cache/pacing are in-memory: multi-instance deployments need
  a shared limiter/cache (arXiv's 3 s rule is per operator, all hosts).
- Document storage uses the existing local-media adapter; production
  needs persistent/object storage behind the same interface.
- PDF page count is a marker-count estimate, not a parse.
- Author dedupe is ORCID or normalized name; same-name different
  people can merge (no disambiguation source wired).
- Citation formatters are deterministic hand implementations for six
  styles (missing fields reported, never invented), not full CSL.
- Catalogue relevance re-sorts the current page after DB pagination.
- P13 frontend integration is still to be done (`apps/web` untouched).
