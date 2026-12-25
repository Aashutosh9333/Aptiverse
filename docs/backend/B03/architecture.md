# B03 Architecture — Unified Review Engine

One engine, domain adapters. A `ReviewRequest` targets exactly one immutable
`SubmissionRevision` (unique `revisionId`). The domain is derived from the
Submission's DB-checked exactly-one subject (`taskId` XOR
`projectEnrollmentId`) — no unvalidated polymorphic `(type, id)` pair.
Future domains (exercise, architecture, documentation) add: a subject FK on
Submission (or their own submission table + FK), an adapter in
`adapters.ts`, and a rubric definition. Queue/assignment/draft/decision/
evidence logic does not fork.

```
revision submitted (contribution | project transaction)
  └─ createReviewRequest() ── PENDING ──claim/assign──▶ ASSIGNED
        ▲                                                │ start/draft
        │ release/expire/reassign                        ▼
        └────────────────────────────────────────── IN_REVIEW
                                                         │ decision tx
                              DECIDED (ACCEPTED|CHANGES_REQUESTED|REJECTED)
                              CANCELLED / EXPIRED (policy exits)
```

- **Adapters** own display context (title/kind/level/tech), evidence id
  (`EVD-…` / `EVD-PRJ-…`), contributor link, and completion side-effects
  (project: `applyProjectDecision` completes+verifies enrollment).
- **Transactions**: every transition locks the request row
  (`SELECT … FOR UPDATE`), checks state/eligibility/current-revision, and
  writes assignment/review/decision/evidence/feedback/activity/notifications
  atomically. Unique constraints are the race backstop (partial unique active
  assignment; unique decision per request/review; unique evidence per
  submission/request/review; dedupe keys on activity/notifications).
- **No simulated review**: requests wait PENDING; no auto-assignment.
  Legacy decision on an unclaimed submission atomically claims first
  (preserved contract, still a real eligible human reviewer).
- **Assignment expiry** is a lazy sweep on queue/claim/detail reads (48h);
  expired work returns to PENDING with notifications. No background job.
- Frontend: TanStack Query server state, mutations invalidate
  queue/summary/analytics/activity/detail; Zustand remains demo/UI only.
