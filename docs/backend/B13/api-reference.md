# B13 Research — API Reference

Base `/api/v1/research`. **55 operations**; OpenAPI totals
**704 paths / 864 operations**; remaining 501 stubs **43**.
Envelope `{ success, item|items, pagination? }`; errors
`{ success:false, error, message, requestId }`; session cookie auth.

| Area | Endpoints |
|---|---|
| Catalogue | `GET /papers` (q/oaStatus/type/yearFrom/yearTo/topic/author/sort/page/pageSize), `GET /papers/:id` (+ owner `workspace` block; legacy `GET /api/v1/papers/:id`) |
| Providers | `GET /providers`, `GET /discover?provider=&q=&limit=&yearFrom=&yearTo=&openAccessOnly=` |
| Import | `POST /import/preview`, `POST /import/confirm`, `POST /import/bibtex`, `POST /import/ris` |
| Library | `GET /library`, `GET /library/recent`, `GET /library/completed`, `POST /library`, `PATCH /library/:paperId`, `PATCH /library/:paperId/progress`, `DELETE /library/:paperId` |
| Collections | `GET/POST /collections`, `GET/PATCH/DELETE /collections/:id`, `GET /collections/public/:id`, `POST /collections/:id/items`, `DELETE /collections/:id/items/:paperId`, `PUT /collections/:id/items/reorder` |
| Documents | `POST/GET /papers/:id/documents`, `GET /documents/:id`, `GET /documents/:id/download`, `DELETE /documents/:id` |
| Annotations | `POST/GET /papers/:id/annotations`, `GET /annotations/search`, `PATCH/DELETE /annotations/:id` |
| Notebook | `GET/PUT /papers/:id/notebook`, `GET /papers/:id/notebook/revisions`, `GET /papers/:id/notebook/export` |
| Citations | `GET /papers/:id/citation?style=&locator=`, `POST/GET /citations`, `POST /bibliography` |
| Discovery aids | `GET /papers/:id/related`, `GET /topics`, `POST/DELETE /topics/:slug/follow` |
| Social/admin | `POST /papers/:id/discussion`, `GET /papers/:id/discussions`, `POST /papers/:id/save-resource`, `POST /papers/:id/report`, `GET /me/analytics`, `PATCH /api/v1/admin/research/papers/:id` |
| Cross-module | `GET /api/v1/institutions/:orgId/research`, `GET /api/v1/search?type=research_paper` |

Typed provider errors: `PROVIDER_NOT_FOUND` 404,
`PROVIDER_RATE_LIMITED` 429,
`PROVIDER_UNAVAILABLE`/`PROVIDER_BAD_RESPONSE` 503.
Notebook conflict: `409 NOTEBOOK_REVISION_CONFLICT`.
Detail per area: the sibling docs in this folder and
frontend-backend-mapping.md.
