# Help Search

`GET /api/v1/help/search?q=&type=&category=` over published articles,
published FAQs and currently effective policies only. PostgreSQL FTS
(weighted generated tsvector + GIN) with `websearch_to_tsquery`, bound
parameters, trigram/title relevance boosts, snippets, pagination, and
curated featured suggestions (labelled) on empty results. Tickets,
drafts, internal notes and private content are never indexed. Published
articles also appear in B01 global search as `help_article`. Search
volume is not tracked per query and is not fabricated in analytics.
