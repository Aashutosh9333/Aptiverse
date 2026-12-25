# Search Ranking
Match: `searchVector @@ websearch_to_tsquery('english', q)` OR title ILIKE %q%
OR trigram similarity(title,q) > 0.3. All input is bound parameters.
Score = exact title 100 / title prefix 80 / title contains 60
      + ts_rank(weighted vector) * 40   (A title > B keywords/tags/skills > C description)
      + similarity(title,q) * 5.
Order (relevance): score DESC, updatedAt DESC, title ASC, type ASC, id ASC — deterministic.
Sort options: relevance | title A–Z | newest (same tie-breakers).
Visibility: paths non-draft, topics live, resources curated, tasks available,
notes owner-only non-deleted. Level filter applies to resources/tasks (others excluded);
tech matches tags/skills exactly or title/module text for paths/topics;
source "Aptiverse" = first-party types, other values match resource source;
personal saved/enrolled/workspace require auth. Facet counts use the same
query/filters ignoring the type selection, and never count other users' notes.
Browse mode (empty q): score 0, newest/title ordering still deterministic.
