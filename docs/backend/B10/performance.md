# Performance

Bounded lists everywhere (bootstrap sections take 20–50, queue/audit
paginated with indexes on status/assignee/created/expiry). Overview and
analytics use counts/groupBys, no per-row N+1 in list DTOs. Actor,
restriction, config and flag caches ~10s with in-process invalidation;
cross-process revocation lag ≤10s is the documented bound. Audit hash
chain uses one advisory lock — correct under concurrency, a known
contention point for very high admin write volume. Announcement
delivery bounded at 1,000 users/transaction. No background worker:
expiry/publish/digest work is operator-triggered, so freshness depends
on operator scheduling.
