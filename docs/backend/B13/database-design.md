# B13 Research — Database Design

Migration `20261229000000_b13_research` (additive). **+17 models,
238 → 255 total.** Free-string enums + Zod + DB CHECKs, consistent
with prior modules. Full rationale per model: model-reuse-audit.md.

## Models
`ResearchPaper`, `ResearchAuthor`, `ResearchPaperAuthor`,
`ResearchIdentifier`, `ResearchAccessLocation`, `ResearchDocument`,
`ResearchCollection`, `ResearchCollectionItem`, `UserPaper`,
`ResearchAnnotation`, `ResearchNotebook`, `ResearchNotebookRevision`,
`ResearchCitation`, `ResearchRelation`, `ResearchTopic`,
`ResearchPaperTopic`, `ResearchTopicFollow`.

## Key constraints
- `ResearchIdentifier` unique (kind, value) — the exact-dedupe
  mechanism (DOI/ARXIV/OPENALEX/SEMANTIC_SCHOLAR/PMID/ISBN/URL,
  normalized before insert).
- `ResearchPaperAuthor` unique (paper, position); authorship order is
  data, not display logic.
- `ResearchCollection` CHECK enforces scope-reference combinations
  (PERSONAL takes no scope ids; DEPARTMENT needs departmentId;
  COHORT needs cohortId; scoped needs organizationId).
- `UserPaper` unique (user, paper); `ResearchCollectionItem` unique
  (collection, paper); `ResearchRelation` unique (from, to, kind)
  with self-edge CHECK; `ResearchDocument` unique
  (owner, paper, version).
- Notebook revisions append-only via DB trigger (UPDATE/DELETE
  blocked); notebook row carries the optimistic-concurrency revision.
- `DiscussionThread.researchPaperId` (B12, SetNull) and
  `ContentReport.targetResearchPaperId` (B10, Cascade) added; the
  migration also restores the full exactly-one-target CHECK on
  ContentReport.
- Paper search: service-maintained `searchText` + generated weighted
  `searchVector` (FTS, GIN) + title trigram index.
- PDF bytes never enter Postgres — opaque storage reference only.
