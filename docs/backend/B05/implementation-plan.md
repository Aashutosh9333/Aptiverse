# B05 Implementation Plan

Prereqs B00–B04 complete-with-minor (69 models, 3-level skills,
unit 73 / integration 79 / e2e 27, OpenAPI 158 paths).

Slices: (1) audit P20–P22 + P23–P25 contracts; (2) schema + additive
migration (shadow throwaway DB for diff, never test DB as shadow);
(3) organizations foundation; (4) job management/publication +
catalogue/details; (5) matching/recommendations/saved/alerts;
(6) drafts/documents/evidence/screening/submission snapshot;
(7) candidate tracking/interviews/analytics + org transition/interview
foundation for B06; (8) search registration; (9) P20/P21/P22 frontend;
(10) demo seed; (11) unit/integration/e2e; (12) OpenAPI/contracts/docs.

Decisions: one `JobApplication` row for draft→submitted; external
tracking as `source=external` rows; documents reuse `MediaAsset`
storage; screening authored in DRAFT only; match = deterministic
signal coverage; no auto-reject/shortlist/apply; demo seed opt-in
non-production only.
