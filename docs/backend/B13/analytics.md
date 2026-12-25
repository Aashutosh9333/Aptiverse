# B13 Research — Analytics

`GET /me/analytics` — the caller's own workspace only: library
counts by status, favorites, collections, annotations, notebook
activity, topics followed, recent activity and recent completions.

- Activity source is B01 `LearningActivity` with
  `entityType="research_paper"` and types `research_paper_saved`,
  `research_paper_completed`, `research_annotation_created`,
  `research_notebook_saved` — no `ResearchActivity` table.
- There is no cross-user or institution research analytics in B13:
  institution views expose collection metadata and capability flags,
  never member reading/annotation behaviour. Citation counts shown
  anywhere are provider-labelled metadata, not platform analytics.
