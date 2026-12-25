# Moderation Workflow

Queue (`GET /admin/moderation/queue`) with status counts and filters:
OPEN, ASSIGNED, INVESTIGATING, ESCALATED, RESOLVED, APPEALED, CLOSED
(reopen = transition to INVESTIGATING with reopened count; appeals are
separate records). Cases are created directly or idempotently from a
report (`report:<id>`). Assignment: manual/claim/reassign/release/
escalate with assignee role checks, optimistic concurrency (version),
atomic claim conflict 409, full assignment history. Duplicate handling
links reports into the surviving case — cases are never destructively
merged. Public IDs: MOD/RPT/APL/INC/SUP prefix-year-6chars, DB-unique,
deep-linkable in P31. Legacy report decision returns 409
`USE_CASE_DECISION`.
