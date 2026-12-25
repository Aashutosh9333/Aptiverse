# B13 Research — Library & Collections

## Library (private)
`UserPaper` rows: status, favorite, tags, lastPage/lastPosition,
opened/completed timestamps; unique (user, paper).
- `GET /library` (status/favorite/tag/q filters), `GET /library/recent`,
  `GET /library/completed`, `POST /library`,
  `PATCH /library/:paperId`, `PATCH /library/:paperId/progress`,
  `DELETE /library/:paperId`.
- Library state is owner-private; it never appears in collections,
  institution views, search or another user's responses.

## Collections (metadata-only sharing)
`ResearchCollection` scopes: PERSONAL, INSTITUTION, DEPARTMENT,
COHORT (B14). Visibility PRIVATE/PUBLIC; DB CHECK enforces
scope-reference combinations.
- `GET/POST /collections`, `GET/PATCH/DELETE /collections/:id`,
  `GET /collections/public/:id`, `POST /collections/:id/items`,
  `DELETE /collections/:id/items/:paperId`,
  `PUT /collections/:id/items/reorder` (exact id set required).
- Items are canonical paper metadata only; restricted papers are
  filtered out for non-admins.
- Scoped management requires `institution.research.manage` in that
  scope (granted to `RESEARCH_COORDINATOR`; owner/admin via ALL).
  Students read cohort collections but cannot create/manage scoped
  collections (403); non-members cannot see them (404).
- `GET /collections?scope=&organizationId=` lists the caller's own
  collections; the institution surface is
  `GET /api/v1/institutions/:orgId/research` (`available: true`).
