# B13 Research — Reading Progress

Progress lives on the private `UserPaper` library row: status,
lastPage/lastPosition, opened/completed timestamps.

## Surface
- `PATCH /library/:paperId/progress` — reader position updates
  (see pdf-reader.md); `PATCH /library/:paperId` — status/favorite/
  tags, including completion.
- `GET /library/recent` — recently opened; `GET /library/completed`
  — finished papers.
- Saving/completing records B01 `LearningActivity`
  (`research_paper_saved` / `research_paper_completed`,
  entityType `research_paper`), feeding `GET /me/analytics`.
- Progress is owner-private: institution/cohort views show
  collection metadata only, never a member's reading state. There is
  no assigned-reading completion tracking in B13 — collections are
  reading lists, not assignments.
