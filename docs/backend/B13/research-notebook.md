# B13 Research — Research Notebook

One markdown notebook per (user, paper), private to the owner.
Distinct from B01 `Note`: paper-scoped, revision-conflicted,
citation-tied export.

## Endpoints
- `GET /papers/:id/notebook` — content + current revision.
- `PUT /papers/:id/notebook` `{ markdown, revision }` — optimistic
  concurrency: a stale save returns
  `409 NOTEBOOK_REVISION_CONFLICT` with the current revision; the
  client reloads/merges instead of silently overwriting.
- `GET /papers/:id/notebook/revisions` — append-only history,
  newest-first (DB trigger blocks UPDATE/DELETE on revisions).
- `GET /papers/:id/notebook/export` — markdown export including the
  paper's citation context.

Saving records B01 activity (`research_notebook_saved`). Notebook
content is never indexed by global search and never visible to
collection members or institution staff.
