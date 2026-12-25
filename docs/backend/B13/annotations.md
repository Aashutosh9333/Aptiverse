# B13 Research — Annotations

Private highlights/comments on a paper: page, kind, color,
selectedText, comment, normalized rects, textQuote, document
version. Owner-only in every direction — annotations are workspace
data, never shared through collections or institution views.

## Endpoints
- `POST /papers/:id/annotations` (legacy
  `POST /api/v1/papers/:id/annotations` kept).
- `GET /papers/:id/annotations?page=&kind=&color=&q=`.
- `GET /annotations/search?q=` — searches the caller's own
  annotations only.
- `PATCH/DELETE /annotations/:id` (owner only; others get 404).

## Notes
- Rects are normalized (0–1) so highlights survive zoom/render
  differences; textQuote anchors re-location if the document version
  changes.
- Creating an annotation records B01 `LearningActivity`
  (`research_annotation_created`, entityType `research_paper`) — no
  separate activity table.
