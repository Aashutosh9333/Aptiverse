# B03 Database Design (41 → 51 models)

New: `ReviewRubric`, `ReviewRubricVersion`, `ReviewRubricCriterion`,
`ReviewRequest`, `ReviewAssignment`, `Review`, `ReviewCriterionResult`,
`ReviewDecision`, `ReviewActivity`, `ReviewerProfile`.
Extended: `ReviewFeedback` (+review/request/criterion links, `revisionN`,
`visibility draft|published`), `SkillEvidence` (+unique `reviewRequestId`/
`reviewId`, `criteriaTotal`, `totalScore`), `Notification` (+`type`,
unique `dedupeKey`).

Key integrity:
- `ReviewRequest.revisionId` unique — one cycle per revision; new revision =
  new cycle, history preserved.
- Partial unique index: one `ACTIVE` assignment per request.
- `ReviewCriterionResult` unique `(reviewId, criterionId)`.
- `ReviewDecision` unique `reviewRequestId` and `reviewId` — exactly one
  finalized decision; evidence uniques make acceptance exactly-once.
- Check constraints: domain/status/outcome/assignment/review enums,
  DECIDED ⇔ outcome present, threshold 0–100, capacity 1–20, visibility.
- Queue indexes: `(status, createdAt)`, `(status, dueAt)`,
  `(domain, status, createdAt)`, `(contributorId, status)`,
  assignment `(reviewerId, status)` / `(status, expiresAt)`.
- Published rubric versions immutable (no mutation API; seed never
  overwrites criteria). Finalized reviews immutable (status guard on every
  write + DECIDED check).
- Migration `20261224300000_b03_review_engine` is additive/non-destructive;
  backfills cycles for pre-B03 submissions with revisions and links existing
  evidence/feedback. No reviewer is invented for in-flight work.
