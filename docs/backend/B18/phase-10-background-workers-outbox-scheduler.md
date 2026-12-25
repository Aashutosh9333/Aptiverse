# B18 Phase 10 — Background Workers, Outbox, Scheduler

## Verdict
**Durable PG outbox + worker loop IMPLEMENTED and logic-tested; running
a worker in any deployed environment is GATED** (nothing is deployed).
Until then jobs remain operator-processed from admin Operations and
outbox rows accumulate `pending` — labelled in health, not hidden.

## What exists
- Schema: `OutboxEvent` model (290th model) + additive migration
  `20270102000000_b18_outbox` (status CHECK, dedupe unique, claim
  indexes). **Coordinator must run `prisma generate` + migrate** where
  engines are available; worker code uses raw SQL so it typechecks and
  runs before generation.
- `apps/api/src/infra/outbox.ts`: `enqueueOutbox(tx, …)` (same-transaction
  producer insert, `ON CONFLICT (dedupeKey) DO NOTHING`), `pgOutboxStore`
  claim via `FOR UPDATE SKIP LOCKED` + lease, `startWorker` loop:
  heartbeat lease renewal, exponential backoff + full jitter (5 s→15 min
  cap), dead-letter at `maxAttempts` (row kept for inspection/replay),
  unknown-topic dead-letter (allowlist only), graceful `stop()` finishing
  in-flight handlers, claim-failure backoff (no crash loop).
- `apps/api/src/worker.ts`: separate process, refuses to start unless
  `WORKER_ENABLED=true` + `DATABASE_URL` (verified: exit 2). Handlers:
  `operations.job` (B10 allowlisted registry; failed run rethrows into
  retry policy) and `email.send` (adapter + idempotency key; OTP/reset
  mail stays synchronous — secrets never queued). Scheduler enqueues
  enforcement-expiry / announcement-publish / export-expiry /
  account-deletion-due / scheduled-publication per window with dedupe
  keys; `notification-digest` deliberately unscheduled (no pipeline).
- Scripts: `pnpm --filter @aptiverse/api worker` (tsx) /
  `worker:start` (dist). Same Docker image as API, command override.

## Semantics
At-least-once delivery; handlers must be idempotent. Scale by running
more worker processes (claims are disjoint); pilot = exactly one.
Payloads: ids + small scalars only, never secrets/tokens/PII dumps.

## Verified in B18 part 2
- Unit: worker loop complete/retry/dead-letter/unknown-topic + backoff
  bounds (fake store) — 10/10 infra tests pass.
- Real PostgreSQL 16 (temp cluster): migration applies; enqueue dedupe
  (2 inserts → 1 row); claim returns row with attempts=1; second claim
  while leased returns 0 rows; expired lease is reclaimable.
- Not verified: end-to-end worker against the full migrated schema
  (needs `prisma generate` + full migrations + seed; coordinator gate).
