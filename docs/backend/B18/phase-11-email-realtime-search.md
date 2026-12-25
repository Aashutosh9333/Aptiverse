# B18 Phase 11 — Email, Realtime (Socket.IO), Search

## Email — verdict: adapter implemented, delivery GATED on domain setup
- `apps/api/src/infra/email.ts` (Resend): 10 s timeout, idempotency-key
  support, result type distinguishes `accepted` / `dev-logged` /
  `not-configured` / `failed`. Auth mail (OTP/reset) now flows through
  it with identical semantics: dev logs, production without provider
  fails closed, codes/links never logged in production.
- **Accepted ≠ delivered.** No bounce/complaint/delivery webhooks are
  configured; UI/copy must say "sent", never "delivered".
- Operator tasks before real email: verify sending domain in Resend,
  publish SPF + DKIM records, DMARC (start `p=none`, monitor, then
  tighten), set `RESEND_API_KEY`/`EMAIL_FROM` on a subdomain
  (e.g. `no-reply@send.<domain>`), send test mail to major providers,
  configure webhook → suppression list. None of this was done (no
  domain purchased/configured).

## Realtime — verdict: single-instance only, horizontal GATED
- Audited `modules/messaging/realtime.ts`: handshake auth via Better
  Auth session cookie + origin allowlist; identity never client-supplied;
  per-event re-authorization through the messaging service (revocation
  is immediate); rooms `user:<id>` / conversation rooms joined only after
  participant check; per-socket rate buckets; presence (90 s TTL) and
  typing (6 s) in-process; PG authoritative, REST works without sockets;
  client reconnect re-syncs via REST (no exactly-once claim).
- Gate: `SOCKET_REDIS_ADAPTER=true` requires `REDIS_URL` (env fail-fast)
  **and** `@socket.io/redis-adapter` + sticky sessions at the proxy.
  The adapter is **not installed or wired**; enabling the flag today
  does not scale anything. Horizontal realtime is claimed only after a
  two-instance test (message on instance A reaches socket on B,
  presence consistent, reconnect across instances) — launch checklist.

## Search — verdict: PG FTS audited, no new engine needed at pilot scale
- B01: weighted generated `tsvector` columns + GIN indexes,
  `websearch_to_tsquery`, `ts_rank`, pg_trgm title similarity;
  suggestions use bounded `LIKE` on titles with visibility/status
  filters and a dedicated rate limit. Queries are parameterized
  (`Prisma.sql`); table aliases come from a fixed allowlist.
- Limits: English stemming only; no typo tolerance beyond trgm; no
  per-tenant index partitioning (visibility enforced in WHERE — keep it
  that way in every new query). Revisit (OpenSearch/Meilisearch) only
  with measured latency/recall evidence; EXPLAIN the top queries on
  staging data (phase-04 list) before adding indexes.
