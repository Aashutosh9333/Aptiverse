# B07 Testing Report

- Unit `tests/unit/b07-messaging.test.ts`: 18 tests — vocabularies/limits/
  consent defaults, anonymous rejection, cursors/direct-key, preview
  privacy, unread floor, receipt privacy (opt-out, delivered≠read),
  deleted-DTO blanking, audit allowlist, attachment content validation
  (PDF/text/DOCX/exe/zip/NUL), filename sanitization, event contract.
- Integration `tests/integration/b07-messaging.test.ts`: 11 tests against
  real PostgreSQL + API subprocess + Socket.IO — request/accept flow,
  socket persist/broadcast/dedupe, receipts/presence/typing, forged-room
  and non-participant 404s, concurrent-send total order, cursor/around/
  after history, private search isolation, reply/edit/revision/delete/
  react, attachment upload/download authz + type rejection, group
  invite/roles/history-from-join, mute/archive per-participant,
  notification dedupe/content-free, block/report/preferences, recruitment
  (viewer/cross-org/terminal freeze), project + review contexts.
- E2E `tests/e2e/b07-messaging.spec.ts`: 4 tests — guest sign-in state (no
  sample data), signed-in list/chat/send, requests/search/settings,
  mobile list→chat + dark overflow. Socket stubbed at network layer;
  live socket covered by integration.
- Regression (24 Dec 2026, all green): unit 113/113 (was 95), integration
  120/120 (was 109, real PG + socket), e2e 44/44 (was 40), lint clean,
  typecheck all packages, API + web production builds, prisma validate,
  demo seed ×2 idempotent (2 conversations / 5 messages / 5 participants,
  no duplicates). Transport verified live: authenticated Socket.IO polling
  AND websocket connect through the Next origin (skipTrailingSlashRedirect
  + explicit /api/socket.io rewrite; without them the handshake 404s).
  One regression found & fixed: shell header crashed when /users/me
  returned an unexpected shape (B05/B06 e2e) — now null-safe.
