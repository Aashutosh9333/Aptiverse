# B13 Research — Cross-Module Integration

- **B01**: `LearningActivity` (`entityType="research_paper"`, types
  saved/completed/annotation/notebook) — no ResearchActivity table;
  save-as-resource via `Resource` + `SavedResource` keyed by the
  paper's public URL.
- **B04**: `localMediaStorage`/`newStorageKey` for private PDFs
  (community-attachment pattern: raw body, signature, checksum).
- **B10**: paper reports via `ContentReport`
  (`targetType: "research_paper"`, `targetResearchPaperId`);
  admin correction/restriction under `admin.content.remove` with
  reason + audit chain. B13 migration restored the full
  exactly-one-target CHECK.
- **B11**: global search branch `research_paper`, published
  metadata only.
- **B12**: paper discussions are `DiscussionThread` +
  `researchPaperId`; participation/moderation rules unchanged.
- **B14**: scoped collections (INSTITUTION/DEPARTMENT/COHORT) with
  `institution.research.manage` (new permission, granted to
  `RESEARCH_COORDINATOR`); `GET /api/v1/institutions/:orgId/research`
  wired `available: true` with capability/coordinate/manage flags
  and metadata-only collections (see
  docs/backend/B14/research-integration.md). P37/P38 frontend
  research views consume this endpoint and create scoped collections
  via `POST /api/v1/research/collections`; guest demo sample data
  stays labelled and unchanged, authenticated users never see sample
  research data.
- **Attention calculator**: pure function in `core.ts`
  (`softmax(QKᵀ/√d_k)V`, validated, unit-tested); frontend-owned
  tool, no endpoint.
