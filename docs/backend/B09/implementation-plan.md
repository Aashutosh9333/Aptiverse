# B09 Implementation Plan

Prereqs B00–B08 COMPLETE WITH MINOR ISSUES reused: B00 route/Zod/error/
transaction standard, B01 search/analytics (live-only), B02 Skill, B03 review
separation (editorial review is distinct, creates no evidence), B04 media
storage seam pattern, B07 notifications, B08 privacy/lifecycle gate.

Decisions: (1) Topic remains the stable lesson identity so progress/
bookmark/quiz/enrollment FKs survive; Course/Module are new hierarchy above
it. (2) One authoritative structured lesson document (validated Json) in
draft + immutable version snapshots; no duplicate block table. (3) Editorial
status separate from legacy learner `status`, synced PUBLISHED→live.
(4) Curriculum roles are assignment rows; platform admin implicit.
(5) Generation = deterministic template simulation; execution unavailable;
scheduled publishing operator-processed. All labelled, none claimed live.

Order: schema+migration (shadow diff, stripped FTS drops) → content/core →
routes → seed → P28 wiring → P29 wiring → learner panels → contracts/OpenAPI
→ tests → docs → full verification (unit/integration/e2e/lint/typecheck/
build/seed×2).
