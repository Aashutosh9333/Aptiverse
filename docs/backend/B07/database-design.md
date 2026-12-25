# B07 Database Design

12 additive models (103 → 115), migration
`20261224700000_b07_messaging_inbox` (non-destructive; no existing table
altered except back-relations). No Prisma enums — validated strings + DB
CHECK constraints, matching B01–B06 conventions. All timestamps UTC.

- `Conversation`: type DIRECT/GROUP/PROJECT/REVIEW/RECRUITMENT/SUPPORT,
  title/description/avatar, `directKey` unique (sorted pair), explicit FKs
  projectId/reviewId/applicationId/organizationId/jobId, lastSequence,
  lastMessageAt/preview/sender, isDemo, version. CHECK enforces context
  shape per type; partial uniques: one PROJECT/REVIEW/RECRUITMENT
  conversation per context.
- `ConversationParticipant`: unique (conversationId,userId), role
  OWNER/ADMIN/MEMBER, status ACTIVE/LEFT/REMOVED, visibleFromSequence,
  deliveredUpToSequence, readUpToSequence (CHECK read ≤ delivered),
  hiddenUpToSequence, archivedAt/mutedUntil/pinnedAt (per-participant).
- `Message`: senderId null = SYSTEM, type TEXT/IMAGE/FILE/LINK/SYSTEM,
  body, linkUrl, clientMessageId, sequence, replyToId self-FK (same
  conversation enforced in service + FK), systemEvent/systemMeta,
  editedAt/editCount, deletedAt/deletedById/deletionScope, generated
  `searchVector` tsvector + GIN, trigram index on body. Uniques:
  (conversationId,sequence), (senderId,clientMessageId).
- `MessageRevision`: previous body per edit (moderation only).
- `MessageAttachment`: messageId nullable = draft, kind/mime/fileName/
  size/dimensions, storageKey unique (opaque), sha256. Bytes never in PG.
- `MessageReaction`: unique (messageId,userId,emoji).
- `MessageHiddenFor`: composite PK (delete-for-me).
- `ConversationInvitation`: kind GROUP_INVITE/PROJECT_INVITE/
  DIRECT_REQUEST, preview, status, expiresAt; partial uniques: one pending
  per (conversation,invitee) and per direct pair.
- `UserBlock`: unique (blockerId,blockedId), no self-block CHECK.
- `MessageReport`: category/status, reporter/reported/conversation/
  message FKs, resolver fields; open-report dedupe in service.
- `MessagingPreference`: audiences + toggles (B08 seam), defaults in code.
- `MessagingAuditLog`: append-only (DB trigger rejects UPDATE/DELETE),
  metadata allowlist only — never bodies/tokens/private URLs.

Indexes cover history (conversationId,sequence), list ordering
(lastMessageAt), unread floors, search (GIN + trigram on body/fileName/
title) and invitation/block/report lookups. Sequence allocation takes the
conversation row lock inside the send transaction, so concurrent sends
serialize into a total order.
