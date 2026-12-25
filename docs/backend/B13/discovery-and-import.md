# B13 Research — Discovery & Import

## Discovery
`GET /discover?provider=crossref|openalex|arxiv|semantic-scholar&q=&limit=&yearFrom=&yearTo=&openAccessOnly=`
returns normalized results labelled with `source`, `persisted:false`,
and `existingPaperId` when the paper is already canonical. Discovery
never writes to the database.

## Import preview / confirm
`POST /import/preview` takes exactly one of: `doi`, `arxivId`,
`providerId`+`provider`, `url`, `manual`, `bibtex`, `ris`.
- URL import is allowlist-only (doi.org, dx.doi.org, arxiv.org,
  www.arxiv.org, openalex.org, semanticscholar.org,
  www.semanticscholar.org); the URL is parsed, **never fetched**.
- Preview returns the normalized paper + `duplicate` match; nothing
  is persisted.
`POST /import/confirm` `{ paper, reusePaperId?, addToLibrary?, collectionId? }`
persists (or reuses) the canonical paper and optionally shelves it.

## Dedupe contract
- **Exact** identifier match (normalized DOI/arXiv/OpenAlex/S2/PMID/
  ISBN/URL) auto-reuses the canonical paper on confirm.
- **Fuzzy** match (near-identical title + year ±1 + same first-author
  family) is flagged in preview and **never auto-merged** — the
  client must pass `reusePaperId` explicitly or a new canonical paper
  is created. Title alone is never identical.
- Reuse fills missing metadata only; existing/curated values win.

## Bulk import
`POST /import/bibtex`, `POST /import/ris`
`{ text, mode: "preview"|"commit", addToLibrary? }` — ≤100 records /
1 MB, per-record `items` + `errors` so one bad record never sinks
the batch.
