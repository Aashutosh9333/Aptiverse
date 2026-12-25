# Testing Report

Unit `tests/unit/b09-curriculum.test.ts` (13): permission matrix, schema/
executable rejection, learner answer stripping, quality gates, markdown
round-trip, grading all kinds, cycle detection, SVG sanitize, template
bounds. Integration `tests/integration/b09-curriculum.test.ts`: guest/
learner/reviewer-role 401/403, hierarchy + slug conflict, draft invisibility,
autosave conflict + foreign-author 403, assessment/exercise privacy, review
separation, publish, learner grading + completion version, republish/
rollback progress preservation, immutability + audit triggers, prerequisite
cycle, duplicate-no-enrollments, reorder, archive/restore, resource dedupe/
unsafe URL, private SVG asset, scheduled process idempotency, analytics,
generate/import/export, seeded published visibility. E2E
`tests/e2e/b09-curriculum.spec.ts` (5): P28 bootstrap + role gate, P29 draft
load/autosave, learner published panels, mobile overflow. Full suite: unit 139 passed, integration 156 passed (seed x2 in setup), e2e 54 passed, lint/typecheck/build clean.
