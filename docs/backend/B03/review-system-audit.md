# B03.01 — Review System Audit (baseline before implementation, 24 Dec 2026)

Prereqs verified: B00 module standard; B01 COMPLETE WITH MINOR (29 models,
search/analytics); B02 COMPLETE WITH MINOR (41 models, projects,
`review-adapter.ts` boundary with `applyProjectDecision`, `SUB-PRJ-…` /
`EVD-PRJ-…`, unit 55 / integration 56 / e2e 14, OpenAPI 76 paths / 89 ops).

## What existed
- One decision path: `POST /reviews/:submissionId/decision` in
  `modules/phase2/routes.ts` (reviewer role, self-review ban, 10/10 boolean
  criteria to accept, feedback required otherwise, evidence upsert exactly
  once via unique `submissionId`, notification + activity in one transaction).
- `GET /reviews/assigned` returned **all** submitted/under-review submissions
  (not "assigned to me"); there was no queue, claim, assignment, workload,
  rubric, draft, or reviewer analytics backend.
- Models reused: `Submission` (exactly-one subject: `taskId` XOR
  `projectEnrollmentId`, DB check), `SubmissionRevision` (immutable,
  unique `(submissionId, n)`), `ReviewFeedback` (published only),
  `SkillEvidence` (unique `submissionId`), `Notification`, `LearningActivity`.
- P17 Review Queue and P11 Revision Review were sample/mock-store driven
  (`reviewQueue.mock.ts`, `revision.mock.ts`, invented counts 24/17/4/7,
  "Sarah Chen" current reviewer, fake diff/files, local claim/release,
  best-effort API calls to non-existent endpoints `/me/reviews`,
  `/reviews/:id/claim`).
- P10/P12 rendered illustrative records with a store-backed live panel;
  P16 Reviews tab was already real (B02); P14 had no reviewer analytics.

## Gaps B03 closes
No assignment lifecycle or concurrency control (two reviewers could decide
the same work), no rubric versioning (criteria were an anonymous boolean[10]),
no private drafts, no queue filters/counts, no expiry/release/reassign, no
decision/assignment audit trail, no deduplicated notifications, evidence not
linked to a review cycle, stale-revision acceptance possible in principle
(decision always targeted the submission, not a revision).

## Preserved contracts
Submission/evidence ids, legacy decision body `{decision, criteria[10],
feedback?}` and response `{ok, decision, evidenceId}`, error codes
(`REVIEWER_ONLY`, `SELF_REVIEW_FORBIDDEN`, `ALREADY_ACCEPTED`,
`CRITERIA_INCOMPLETE`, `FEEDBACK_REQUIRED`), submission status strings,
project HTTP APIs, all 40 screens/UI/tokens/responsive/dark, demo-mode
contribution journey (labelled demo in P11 when signed out).
