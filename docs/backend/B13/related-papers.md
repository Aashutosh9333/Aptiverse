# B13 Research — Related Papers

`GET /papers/:id/related` combines:
- Explicit `ResearchRelation` edges (RELATED / CITES; unique
  (from, to, kind), self-edge CHECK) — e.g. the seeded
  BERT → Attention Is All You Need edge.
- Deterministic overlap computed at read time: shared topics and
  shared authors with the canonical paper.

Restricted papers are filtered from related results for non-admins.
No provider "recommendations" call is made and no reading behaviour
of other users influences results — relatedness is metadata-derived
only, so it leaks nothing about private workspaces.
