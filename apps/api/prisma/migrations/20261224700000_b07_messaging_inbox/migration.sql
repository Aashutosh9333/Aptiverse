-- B07 Messaging / Inbox: additive only (12 new tables). PostgreSQL is
-- authoritative; Socket.IO is transport only. No existing table is
-- altered, no data is rewritten. Migration-owned extras (partial unique
-- indexes for one-conversation-per-context, check constraints, message
-- FTS generated column) follow the B01-B06 pattern: Prisma schema does
-- not model them, and future diffs must strip their drops.

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "avatarStorageKey" TEXT,
    "avatarMimeType" TEXT,
    "createdById" TEXT,
    "directKey" TEXT,
    "projectId" TEXT,
    "reviewId" TEXT,
    "applicationId" TEXT,
    "organizationId" TEXT,
    "jobId" TEXT,
    "lastSequence" INTEGER NOT NULL DEFAULT 0,
    "lastMessageAt" TIMESTAMP(3),
    "lastMessagePreview" TEXT NOT NULL DEFAULT '',
    "lastMessageSenderId" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversationParticipant" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "visibleFromSequence" INTEGER NOT NULL DEFAULT 0,
    "deliveredUpToSequence" INTEGER NOT NULL DEFAULT 0,
    "readUpToSequence" INTEGER NOT NULL DEFAULT 0,
    "lastReadAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "mutedUntil" TIMESTAMP(3),
    "pinnedAt" TIMESTAMP(3),
    "hiddenUpToSequence" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConversationParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT,
    "type" TEXT NOT NULL DEFAULT 'TEXT',
    "body" TEXT NOT NULL DEFAULT '',
    "linkUrl" TEXT,
    "clientMessageId" TEXT,
    "sequence" INTEGER NOT NULL,
    "replyToId" TEXT,
    "systemEvent" TEXT,
    "systemMeta" JSONB,
    "editedAt" TIMESTAMP(3),
    "editCount" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "deletionScope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageRevision" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "previousBody" TEXT NOT NULL,
    "editedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageAttachment" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "messageId" TEXT,
    "uploaderId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileName" TEXT NOT NULL DEFAULT '',
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReaction" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageReaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageHiddenFor" (
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageHiddenFor_pkey" PRIMARY KEY ("messageId", "userId")
);

-- CreateTable
CREATE TABLE "ConversationInvitation" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT,
    "kind" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "preview" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConversationInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBlock" (
    "id" TEXT NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReport" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reportedUserId" TEXT NOT NULL,
    "conversationId" TEXT,
    "messageId" TEXT,
    "category" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'open',
    "resolvedById" TEXT,
    "resolutionNote" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessageReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessagingPreference" (
    "userId" TEXT NOT NULL,
    "directMessages" TEXT NOT NULL DEFAULT 'connections',
    "recruiterMessages" TEXT NOT NULL DEFAULT 'connections',
    "groupInvitations" TEXT NOT NULL DEFAULT 'connections',
    "messageRequests" BOOLEAN NOT NULL DEFAULT true,
    "presenceVisibility" TEXT NOT NULL DEFAULT 'connections',
    "readReceipts" BOOLEAN NOT NULL DEFAULT true,
    "typingIndicators" BOOLEAN NOT NULL DEFAULT true,
    "messageNotifications" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessagingPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "MessagingAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "conversationId" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessagingAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_directKey_key" ON "Conversation"("directKey");
CREATE INDEX "Conversation_type_lastMessageAt_idx" ON "Conversation"("type", "lastMessageAt");
CREATE INDEX "Conversation_projectId_idx" ON "Conversation"("projectId");
CREATE INDEX "Conversation_reviewId_idx" ON "Conversation"("reviewId");
CREATE INDEX "Conversation_applicationId_idx" ON "Conversation"("applicationId");
CREATE INDEX "Conversation_organizationId_lastMessageAt_idx" ON "Conversation"("organizationId", "lastMessageAt");
CREATE UNIQUE INDEX "ConversationParticipant_conversationId_userId_key" ON "ConversationParticipant"("conversationId", "userId");
CREATE INDEX "ConversationParticipant_userId_status_idx" ON "ConversationParticipant"("userId", "status");
CREATE INDEX "ConversationParticipant_conversationId_status_idx" ON "ConversationParticipant"("conversationId", "status");
CREATE UNIQUE INDEX "Message_conversationId_sequence_key" ON "Message"("conversationId", "sequence");
CREATE UNIQUE INDEX "Message_senderId_clientMessageId_key" ON "Message"("senderId", "clientMessageId");
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId", "createdAt");
CREATE INDEX "Message_senderId_createdAt_idx" ON "Message"("senderId", "createdAt");
CREATE INDEX "MessageRevision_messageId_createdAt_idx" ON "MessageRevision"("messageId", "createdAt");
CREATE UNIQUE INDEX "MessageAttachment_storageKey_key" ON "MessageAttachment"("storageKey");
CREATE INDEX "MessageAttachment_conversationId_createdAt_idx" ON "MessageAttachment"("conversationId", "createdAt");
CREATE INDEX "MessageAttachment_messageId_idx" ON "MessageAttachment"("messageId");
CREATE INDEX "MessageAttachment_uploaderId_createdAt_idx" ON "MessageAttachment"("uploaderId", "createdAt");
CREATE UNIQUE INDEX "MessageReaction_messageId_userId_emoji_key" ON "MessageReaction"("messageId", "userId", "emoji");
CREATE INDEX "MessageReaction_messageId_idx" ON "MessageReaction"("messageId");
CREATE INDEX "MessageHiddenFor_userId_idx" ON "MessageHiddenFor"("userId");
CREATE INDEX "ConversationInvitation_toUserId_status_createdAt_idx" ON "ConversationInvitation"("toUserId", "status", "createdAt");
CREATE INDEX "ConversationInvitation_conversationId_status_idx" ON "ConversationInvitation"("conversationId", "status");
CREATE INDEX "ConversationInvitation_fromUserId_toUserId_status_idx" ON "ConversationInvitation"("fromUserId", "toUserId", "status");
CREATE UNIQUE INDEX "UserBlock_blockerId_blockedId_key" ON "UserBlock"("blockerId", "blockedId");
CREATE INDEX "UserBlock_blockedId_idx" ON "UserBlock"("blockedId");
CREATE INDEX "MessageReport_status_createdAt_idx" ON "MessageReport"("status", "createdAt");
CREATE INDEX "MessageReport_reporterId_createdAt_idx" ON "MessageReport"("reporterId", "createdAt");
CREATE INDEX "MessageReport_reportedUserId_status_idx" ON "MessageReport"("reportedUserId", "status");
CREATE INDEX "MessagingAuditLog_conversationId_createdAt_idx" ON "MessagingAuditLog"("conversationId", "createdAt");
CREATE INDEX "MessagingAuditLog_actorId_createdAt_idx" ON "MessagingAuditLog"("actorId", "createdAt");
CREATE INDEX "MessagingAuditLog_action_createdAt_idx" ON "MessagingAuditLog"("action", "createdAt");

-- One conversation per context (race backstop for create-or-get).
CREATE UNIQUE INDEX "Conversation_project_context_key" ON "Conversation"("projectId") WHERE "type" = 'PROJECT' AND "projectId" IS NOT NULL;
CREATE UNIQUE INDEX "Conversation_review_context_key" ON "Conversation"("reviewId") WHERE "type" = 'REVIEW' AND "reviewId" IS NOT NULL;
CREATE UNIQUE INDEX "Conversation_application_context_key" ON "Conversation"("applicationId") WHERE "type" = 'RECRUITMENT' AND "applicationId" IS NOT NULL;
-- One pending invitation per (conversation, invitee) and per direct pair.
CREATE UNIQUE INDEX "ConversationInvitation_pending_conversation_key" ON "ConversationInvitation"("conversationId", "toUserId") WHERE "status" = 'PENDING' AND "conversationId" IS NOT NULL;
CREATE UNIQUE INDEX "ConversationInvitation_pending_direct_key" ON "ConversationInvitation"("fromUserId", "toUserId") WHERE "status" = 'PENDING' AND "kind" = 'DIRECT_REQUEST';

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MessageRevision" ADD CONSTRAINT "MessageRevision_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageHiddenFor" ADD CONSTRAINT "MessageHiddenFor_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBlock" ADD CONSTRAINT "UserBlock_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBlock" ADD CONSTRAINT "UserBlock_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MessagingPreference" ADD CONSTRAINT "MessagingPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Check constraints (validated string domains + context shape).
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_type_check" CHECK ("type" IN ('DIRECT','GROUP','PROJECT','REVIEW','RECRUITMENT','SUPPORT'));
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_context_check" CHECK (
  ("type" = 'DIRECT' AND "directKey" IS NOT NULL AND "projectId" IS NULL AND "reviewId" IS NULL AND "applicationId" IS NULL)
  OR ("type" = 'GROUP' AND "directKey" IS NULL AND "projectId" IS NULL AND "reviewId" IS NULL AND "applicationId" IS NULL)
  OR ("type" = 'PROJECT' AND "projectId" IS NOT NULL AND "directKey" IS NULL AND "reviewId" IS NULL AND "applicationId" IS NULL)
  OR ("type" = 'REVIEW' AND "reviewId" IS NOT NULL AND "directKey" IS NULL AND "projectId" IS NULL AND "applicationId" IS NULL)
  OR ("type" = 'RECRUITMENT' AND "applicationId" IS NOT NULL AND "organizationId" IS NOT NULL AND "directKey" IS NULL AND "projectId" IS NULL AND "reviewId" IS NULL)
  OR ("type" = 'SUPPORT')
);
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_sequence_check" CHECK ("lastSequence" >= 0);
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_role_check" CHECK ("role" IN ('OWNER','ADMIN','MEMBER'));
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_status_check" CHECK ("status" IN ('ACTIVE','LEFT','REMOVED'));
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_cursor_check" CHECK (
  "visibleFromSequence" >= 0 AND "deliveredUpToSequence" >= 0
  AND "readUpToSequence" >= 0 AND "hiddenUpToSequence" >= 0
  AND "readUpToSequence" <= "deliveredUpToSequence"
);
ALTER TABLE "Message" ADD CONSTRAINT "Message_type_check" CHECK ("type" IN ('TEXT','IMAGE','FILE','LINK','SYSTEM'));
ALTER TABLE "Message" ADD CONSTRAINT "Message_sequence_check" CHECK ("sequence" >= 1);
ALTER TABLE "Message" ADD CONSTRAINT "Message_sender_check" CHECK (("type" = 'SYSTEM') = ("senderId" IS NULL));
ALTER TABLE "Message" ADD CONSTRAINT "Message_deletion_check" CHECK ("deletionScope" IS NULL OR "deletionScope" IN ('everyone','moderator'));
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_kind_check" CHECK ("kind" IN ('IMAGE','FILE'));
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_size_check" CHECK ("sizeBytes" > 0);
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_kind_check" CHECK ("kind" IN ('GROUP_INVITE','PROJECT_INVITE','DIRECT_REQUEST'));
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_status_check" CHECK ("status" IN ('PENDING','ACCEPTED','DECLINED','REVOKED','EXPIRED'));
ALTER TABLE "ConversationInvitation" ADD CONSTRAINT "ConversationInvitation_shape_check" CHECK (("kind" = 'DIRECT_REQUEST') = ("conversationId" IS NULL));
ALTER TABLE "UserBlock" ADD CONSTRAINT "UserBlock_self_check" CHECK ("blockerId" <> "blockedId");
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_category_check" CHECK ("category" IN ('spam','harassment','fraud','impersonation','threat','inappropriate','other'));
ALTER TABLE "MessageReport" ADD CONSTRAINT "MessageReport_status_check" CHECK ("status" IN ('open','reviewing','actioned','dismissed'));
ALTER TABLE "MessagingPreference" ADD CONSTRAINT "MessagingPreference_direct_check" CHECK ("directMessages" IN ('everyone','connections','nobody'));
ALTER TABLE "MessagingPreference" ADD CONSTRAINT "MessagingPreference_recruiter_check" CHECK ("recruiterMessages" IN ('everyone','connections','nobody'));
ALTER TABLE "MessagingPreference" ADD CONSTRAINT "MessagingPreference_group_check" CHECK ("groupInvitations" IN ('everyone','connections','nobody'));
ALTER TABLE "MessagingPreference" ADD CONSTRAINT "MessagingPreference_presence_check" CHECK ("presenceVisibility" IN ('everyone','connections','nobody'));

-- B07 private message search: generated tsvector over the body only.
-- Deleted bodies are blanked by the service, so they leave the index.
ALTER TABLE "Message" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("body", ''))) STORED;
CREATE INDEX "Message_searchVector_idx" ON "Message" USING GIN ("searchVector");
-- Trigram index for substring/filename-style matching in private search
-- (pg_trgm installed by B01).
CREATE INDEX "Message_body_trgm_idx" ON "Message" USING GIN ("body" gin_trgm_ops);
CREATE INDEX "MessageAttachment_fileName_trgm_idx" ON "MessageAttachment" USING GIN ("fileName" gin_trgm_ops);
CREATE INDEX "Conversation_title_trgm_idx" ON "Conversation" USING GIN ("title" gin_trgm_ops);

-- Append-only messaging audit (B06 pattern): UPDATE/DELETE raise.
CREATE OR REPLACE FUNCTION messaging_audit_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'MessagingAuditLog is append-only';
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS "MessagingAuditLog_immutable" ON "MessagingAuditLog";
CREATE TRIGGER "MessagingAuditLog_immutable"
  BEFORE UPDATE OR DELETE ON "MessagingAuditLog"
  FOR EACH ROW EXECUTE FUNCTION messaging_audit_immutable();
