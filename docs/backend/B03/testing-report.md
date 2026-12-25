# B03 Testing Report (24 Dec 2026, sandbox; embedded PostgreSQL test DB)

- **Unit 63/63** (55 pre-B03 + 8 new `tests/unit/b03-reviews.test.ts`):
  rubric shape/threshold, all-pass, 9/10 blocked, missing criteria, optional
  neither blocks nor rescues, weighted scoring, state mapping round-trip.
- **Integration 64/64** (56 + 8 new `tests/integration/b03-reviews.test.ts`):
  A guest 401/learner 403; B cycle creation, queue/summary/detail/rubrics,
  unrelated learner 404; C self-review claim+decision forbidden; D concurrent
  claims exactly one winner + one active assignment, loser cannot decide,
  start/reassign/release/manual-assign authz; E draft privacy + version
  conflict + criterion persistence + draft feedback hidden + changes decision
  publishes feedback + finalized immutable + notifications; F new revision =
  new cycle, stale cycle cannot accept, feedback response, scored acceptance,
  evidence exactly once, duplicate 409, analytics/activity; G unavailable
  reviewer, cancel leaves queue, rejection needs reason, no evidence;
  H project through the same engine, `EVD-PRJ-…`, enrollment verified.
  Global setup: migrate deploy + seed twice (idempotency) on guarded test DB.
- **E2E 20/20** (14 + 6 new `tests/e2e/b03-reviews.spec.ts`): P17 guest /
  learner-denied / reviewer rows+counts+workload+claim; P11 rubric workspace
  + decision, decided immutable + evidence link; mobile + dark mode no
  horizontal overflow. Prototype demo journey (claim→submit→changes→
  resubmit→accept→evidence) still passes in labelled demo mode.
- Lint clean, typecheck (8/8 tasks), solo production build pass.
- Note: e2e uses network-fulfilled API fixtures (B01/B02 pattern); live
  behaviour is covered by integration tests against real PostgreSQL.
