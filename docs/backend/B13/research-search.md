# B13 Research — Research Search

## Catalogue search
`GET /papers?q=&oaStatus=&type=&yearFrom=&yearTo=&topic=&author=&sort=&page=&pageSize=`
— PostgreSQL FTS over the generated weighted `searchVector`
(service-maintained `searchText`) plus title trigram matching for
near-miss titles. Filters compose; restricted papers are excluded
for non-admins.
- Known limitation: relevance re-sorts the current page after DB
  pagination.

## Global search (B11 reuse)
`GET /api/v1/search?type=research_paper` — published metadata only.
Private workspace content (library, annotations, notebook,
documents) is never indexed, for any user including the owner via
global search; own-annotation search is the separate
`GET /annotations/search`.

## Anonymous access
Anonymous users may read public metadata (catalogue, paper detail,
public collections); workspace writes require a full account
(`requireFullAccount`).
