# B07 Architecture

## Shape
- `apps/api/src/modules/messaging/` — one domain per B00:
  `core.ts` (consent, DTOs, cursors, audit, notifications),
  `service.ts` (all use-cases; REST and socket share it),
  `realtime.ts` (Socket.IO attach, handshake auth, per-event authz,
  presence/typing registries), `routes.ts` (thin Zod handlers),
  `attachments.ts` (content validation + B04 storage seam),
  `events.ts` (protocol v1 contract + broadcast seam).
- PostgreSQL is authoritative. Socket.IO is transport only: persist in a
  transaction → ack sender → broadcast to rooms. A missed broadcast is
  reconciled by sequence sync, never data loss.
- Rooms: `conversation:<id>` and `user:<id>` only. Private payloads are
  never broadcast globally.
- Frontend: TanStack Query owns server truth; Zustand owns UI state,
  drafts, outbox, presence/typing views; one shared socket provider
  (`MessagingProvider`) patches query caches and clears private state on
  logout/session expiry.

## Dependencies added (why)
- `socket.io` (api) + `socket.io-client` (web), ^4.8.4. Rooms, acks,
  reconnection with backoff/jitter and polling fallback are built in.
  Raw `ws` would need all of that hand-rolled; SSE is one-way (send/read/
  typing would still need HTTP); Pusher/Ably are paid services and break
  the zero-cost rule. No Redis/Kafka/microservices: presence/typing/rooms
  are in-memory on a single API instance; the Redis adapter + sticky
  sessions are the documented scale-out path (performance-and-scaling.md),
  explicitly not claimed as tested.

## Boundaries
SUPPORT type reserved with no creation path (no fabricated agent).
B08 owns full settings (messaging preferences are the seam). B10 owns the
moderation console (report queue API is the seam). B12 forums, B14 cohort
channels and B17 AI are not built; AI gets no unrestricted message access.
