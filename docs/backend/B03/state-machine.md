# B03 State Machine

Request: `PENDING → ASSIGNED → IN_REVIEW → DECIDED`
(outcomes `ACCEPTED | CHANGES_REQUESTED | REJECTED`), plus policy exits
`CANCELLED` (contributor/admin before decision) and `EXPIRED` (admin,
unclaimed past due). Assignment: `ACTIVE → RELEASED | REASSIGNED | EXPIRED |
COMPLETED | CANCELLED`. Review: `DRAFT → FINALIZED`, `DRAFT → SUPERSEDED`
(release/reassign/expire/cancel).

Rules:
- Distinct request state vs outcome vs legacy `Submission.status` mirror
  (PENDING/ASSIGNED→`submitted`, IN_REVIEW→`under-review`,
  DECIDED→`accepted|changes-requested|rejected`,
  CANCELLED/EXPIRED→`changes-requested` to unlock a fresh revision).
- Target revision is fixed at cycle creation; deciding a cycle after a newer
  revision exists → 409 `STALE_REVISION` (decided cycles → `ALREADY_DECIDED`).
- Eligibility: reviewer/admin role, not banned, never own work, available,
  under capacity — checked on claim/assign/reassign and legacy auto-claim.
- Changes-requested/rejected require actionable feedback (overall or
  criterion); rejected requires a reason. Acceptance requires every required
  criterion evaluated + passed and threshold met.
- Duplicate/concurrent transitions conflict (409) rather than double-apply:
  claim race, draft version conflict, duplicate decision/evidence.
- Due 48h from request; assignment expiry 48h (lazy sweep → PENDING).
