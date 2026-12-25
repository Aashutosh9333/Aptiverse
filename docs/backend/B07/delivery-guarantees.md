# B07 Delivery Guarantees

States: PENDING (client outbox) → SENT (persisted + ack) → DELIVERED
(participant delivered cursor ≥ sequence) → READ (read cursor, privacy
 permitting) / FAILED (hard rejection, visible retry).

- Send = validate → persist in PG transaction (sequence allocated under
  row lock, preview/unread/notifications updated atomically) → ack →
  broadcast. REST and socket share one service.
- Idempotency: `clientMessageId` unique per sender; retries return the
  original message with `deduplicated: true`, including concurrent
  duplicates (unique-violation winner is returned).
- Guarantee is at-least-once transport + dedupe + sequence reconciliation.
  Exactly-once is NOT claimed. No outbox table: PostgreSQL is the outbox —
  reconnect sync (`afterSequence`) reconciles any missed broadcast.
- Online ≠ read; delivered ≠ read. Cursors are monotonic (regressions
  ignored, DB CHECK read ≤ delivered). Group receipts are bounded counts.
- Offline: client outbox queues in order, retries with socket.io backoff/
  jitter, network/429/5xx stay pending, hard 4xx become FAILED with retry
  affordance. Nothing is silently dropped; drafts/outbox clear on logout.
