# B13 Research — Provider Integrations

Official APIs only: **Crossref** (DOI), **OpenAlex** (discovery),
**arXiv**, **Semantic Scholar**. No Google Scholar or publisher
scraping; no full-text fetching — access locations are links.

## Client behaviour (`providers.ts`)
- Config via env (all optional): `CROSSREF_MAILTO` (polite pool),
  `OPENALEX_API_KEY` (free key; since Feb 2026 OpenAlex ignores
  legacy `mailto` — `OPENALEX_MAILTO` accepted but unused),
  `SEMANTIC_SCHOLAR_API_KEY`, `*_API_BASE_URL` overrides
  (mirror/test-fixture seam only), `RESEARCH_PROVIDER_TIMEOUT_MS`,
  `RESEARCH_DOCUMENT_MAX_BYTES`.
- Per-provider serialized pacing: Crossref/OpenAlex 120 ms, arXiv
  3.1 s (per arXiv's terms), Semantic Scholar 1.05 s.
- 10 s timeout (configurable); ≤3 attempts on 429/5xx/network,
  honouring Retry-After capped at 5 s.
- Zod-validated responses; in-memory 10-minute TTL cache (≤500
  entries). **Single-instance limitation**: multi-instance
  deployments need a shared limiter/cache (arXiv's 3 s rule is per
  operator, all hosts).
- Honest typed errors: `PROVIDER_NOT_FOUND` 404,
  `PROVIDER_RATE_LIMITED` 429,
  `PROVIDER_UNAVAILABLE`/`PROVIDER_BAD_RESPONSE` 503. Failures are
  surfaced, never masked with sample data.
- Attribution strings ship in `/providers` and `/discover`
  responses, including arXiv's required thank-you line.
- `GET /providers` exposes mode/configured flags + attribution,
  never secrets.

## Citation.js
Evaluated, **not adopted**: MIT, but modular `@citation-js/*` +
citeproc-js (CPAL 1.0) + CSL style bundle is heavy for six fixed
styles. Deterministic hand formatters report `missingFields` and
never invent metadata. Revisit if arbitrary CSL styles are needed.

## Testing
Tests never call live providers: unit tests mock fetch; integration
tests point `*_API_BASE_URL` at a local fixture server. No live
smoke in CI (manual smoke steps in frontend-backend-mapping.md).
