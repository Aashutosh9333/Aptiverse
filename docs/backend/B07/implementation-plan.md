# B07 Implementation Plan

Status: implemented and verified (see testing-report.md / completion-report.md).

1. Audit P26 + notifications + contracts → frontend-backend-mapping.md.
2. Schema: 12 additive models (103 → 115), hand-written migration
   `20261224700000_b07_messaging_inbox`, shadow-DB diff checked.
3. Backend: one `messaging/` domain (core/service/realtime/routes/
   attachments/events) following the B00 route → service → Prisma standard.
4. Realtime: Socket.IO server + client (new dependencies, justified in
   architecture.md), in-memory single-instance, Redis adapter future only.
5. Frontend: P26 rewritten on TanStack Query + Zustand + shared socket
   provider; mock tree and simulated socket deleted; layout/tokens kept.
6. Cross-page: shell inbox badge/nav, P22/P25 application buttons, P16
   project button; deep links `/inbox?conversation=&message=`.
7. Tests: unit + integration (real PG + socket) + e2e (network-fulfilled).
8. Docs/OpenAPI/contracts/env/README/ER/dictionary updated in same change.

Priorities honoured: Essential (direct/conversation/realtime/history/
unread/search/block/report/recruitment/review/notification/responsive/
offline) and High (receipts/typing/presence/attachments/replies/edit/
delete/archive/mute/project/group) are all implemented; SUPPORT, B08 full
settings, B10 moderation console, B12 forums, B14 cohorts and B17 AI are
explicit future boundaries, not stubs pretending to work.
