-- B11 Help/Support/Legal/KB: additive, non-destructive (extends B10 tickets).
-- DropForeignKey
ALTER TABLE "SupportTicketMessage" DROP CONSTRAINT "SupportTicketMessage_authorId_fkey";

-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "actualBehavior" TEXT,
ADD COLUMN     "agentLastReadAt" TIMESTAMP(3),
ADD COLUMN     "browser" TEXT,
ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "dedupeKey" TEXT,
ADD COLUMN     "duplicateOfId" TEXT,
ADD COLUMN     "escalatedAt" TIMESTAMP(3),
ADD COLUMN     "escalatedById" TEXT,
ADD COLUMN     "escalationReason" TEXT,
ADD COLUMN     "escalationTeam" TEXT,
ADD COLUMN     "expectedBehavior" TEXT,
ADD COLUMN     "firstResponseAt" TIMESTAMP(3),
ADD COLUMN     "guestEmail" TEXT,
ADD COLUMN     "guestName" TEXT,
ADD COLUMN     "guestTokenExpiresAt" TIMESTAMP(3),
ADD COLUMN     "guestTokenHash" TEXT,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "lastAgentMessageAt" TIMESTAMP(3),
ADD COLUMN     "lastRequesterMessageAt" TIMESTAMP(3),
ADD COLUMN     "os" TEXT,
ADD COLUMN     "pageUrl" TEXT,
ADD COLUMN     "reopenedCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "requesterLastReadAt" TIMESTAMP(3),
ADD COLUMN     "resolutionSummary" TEXT,
ADD COLUMN     "resolvedAt" TIMESTAMP(3),
ADD COLUMN     "stepsToReproduce" TEXT,
ALTER COLUMN "requesterId" DROP NOT NULL,
ALTER COLUMN "category" SET DEFAULT 'other',
ALTER COLUMN "status" SET DEFAULT 'OPEN';

-- AlterTable
ALTER TABLE "SupportTicketMessage" ADD COLUMN     "authorKind" TEXT NOT NULL DEFAULT 'user',
ADD COLUMN     "editedAt" TIMESTAMP(3),
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'reply',
ADD COLUMN     "noteKind" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "authorId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "SupportTicketMessageRevision" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "previousBody" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicketMessageRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicketAttachment" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "messageId" TEXT,
    "uploaderId" TEXT,
    "uploaderKind" TEXT NOT NULL DEFAULT 'user',
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicketAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicketAssignment" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "assigneeId" TEXT,
    "previousAssigneeId" TEXT,
    "assignedById" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicketAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicketEvent" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "actorId" TEXT,
    "actorKind" TEXT NOT NULL DEFAULT 'system',
    "type" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicketEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicketSatisfaction" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "userId" TEXT,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportTicketSatisfaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "icon" TEXT NOT NULL DEFAULT 'book',
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HelpCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpArticle" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "body" JSONB NOT NULL DEFAULT '[]',
    "bodyText" TEXT NOT NULL DEFAULT '',
    "searchText" TEXT NOT NULL DEFAULT '',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "authorId" TEXT,
    "publishedVersion" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "readingMinutes" INTEGER NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "HelpArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpArticleVersion" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "body" JSONB NOT NULL DEFAULT '[]',
    "bodyText" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT,
    "tagSlugs" JSONB NOT NULL DEFAULT '[]',
    "changeSummary" TEXT NOT NULL DEFAULT '',
    "baseVersionNumber" INTEGER NOT NULL DEFAULT 0,
    "authorId" TEXT,
    "publishedById" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HelpArticleVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpTag" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "HelpTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpArticleTag" (
    "articleId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "HelpArticleTag_pkey" PRIMARY KEY ("articleId","tagId")
);

-- CreateTable
CREATE TABLE "HelpArticleRelation" (
    "articleId" TEXT NOT NULL,
    "relatedId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HelpArticleRelation_pkey" PRIMARY KEY ("articleId","relatedId")
);

-- CreateTable
CREATE TABLE "HelpArticleFeedback" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT,
    "guestKeyHash" TEXT,
    "helpful" BOOLEAN NOT NULL,
    "comment" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HelpArticleFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpArticleViewDaily" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HelpArticleViewDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpFaq" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "categoryId" TEXT,
    "relatedArticleId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "HelpFaq_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyDocument" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'platform',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "acceptanceKind" TEXT NOT NULL DEFAULT 'none',
    "requiresAcceptance" BOOLEAN NOT NULL DEFAULT false,
    "legalReviewStatus" TEXT NOT NULL DEFAULT 'unreviewed',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "currentVersionNumber" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PolicyDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyVersion" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "versionLabel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "body" JSONB NOT NULL DEFAULT '[]',
    "bodyText" TEXT NOT NULL DEFAULT '',
    "changeSummary" TEXT NOT NULL DEFAULT '',
    "materialChange" BOOLEAN NOT NULL DEFAULT false,
    "effectiveAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "authorId" TEXT,
    "publishedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "PolicyVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyAcceptance" (
    "id" TEXT NOT NULL,
    "policyVersionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'explicit',
    "ipMasked" TEXT,
    "userAgent" TEXT,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyAcceptance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CookieConsent" (
    "userId" TEXT NOT NULL,
    "functional" BOOLEAN NOT NULL DEFAULT false,
    "analytics" BOOLEAN NOT NULL DEFAULT false,
    "marketing" BOOLEAN NOT NULL DEFAULT false,
    "policyVersionLabel" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CookieConsent_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ServiceIncident" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'investigating',
    "severity" TEXT NOT NULL DEFAULT 'minor',
    "services" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "summary" TEXT NOT NULL DEFAULT '',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "scheduledStart" TIMESTAMP(3),
    "scheduledEnd" TIMESTAMP(3),
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceIncidentUpdate" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServiceIncidentUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupportTicketMessageRevision_messageId_createdAt_idx" ON "SupportTicketMessageRevision"("messageId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicketAttachment_storageKey_key" ON "SupportTicketAttachment"("storageKey");

-- CreateIndex
CREATE INDEX "SupportTicketAttachment_ticketId_createdAt_idx" ON "SupportTicketAttachment"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicketAttachment_messageId_idx" ON "SupportTicketAttachment"("messageId");

-- CreateIndex
CREATE INDEX "SupportTicketAssignment_ticketId_createdAt_idx" ON "SupportTicketAssignment"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicketAssignment_assigneeId_createdAt_idx" ON "SupportTicketAssignment"("assigneeId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicketEvent_ticketId_createdAt_idx" ON "SupportTicketEvent"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicketEvent_type_createdAt_idx" ON "SupportTicketEvent"("type", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicketSatisfaction_ticketId_key" ON "SupportTicketSatisfaction"("ticketId");

-- CreateIndex
CREATE INDEX "SupportTicketSatisfaction_rating_createdAt_idx" ON "SupportTicketSatisfaction"("rating", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "HelpCategory_slug_key" ON "HelpCategory"("slug");

-- CreateIndex
CREATE INDEX "HelpCategory_parentId_sortOrder_idx" ON "HelpCategory"("parentId", "sortOrder");

-- CreateIndex
CREATE INDEX "HelpCategory_status_sortOrder_idx" ON "HelpCategory"("status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "HelpArticle_slug_key" ON "HelpArticle"("slug");

-- CreateIndex
CREATE INDEX "HelpArticle_status_categoryId_sortOrder_idx" ON "HelpArticle"("status", "categoryId", "sortOrder");

-- CreateIndex
CREATE INDEX "HelpArticle_status_featured_publishedAt_idx" ON "HelpArticle"("status", "featured", "publishedAt");

-- CreateIndex
CREATE INDEX "HelpArticle_status_publishedAt_idx" ON "HelpArticle"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "HelpArticleVersion_articleId_status_idx" ON "HelpArticleVersion"("articleId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HelpArticleVersion_articleId_versionNumber_key" ON "HelpArticleVersion"("articleId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "HelpTag_slug_key" ON "HelpTag"("slug");

-- CreateIndex
CREATE INDEX "HelpArticleTag_tagId_idx" ON "HelpArticleTag"("tagId");

-- CreateIndex
CREATE INDEX "HelpArticleRelation_relatedId_idx" ON "HelpArticleRelation"("relatedId");

-- CreateIndex
CREATE INDEX "HelpArticleFeedback_articleId_helpful_idx" ON "HelpArticleFeedback"("articleId", "helpful");

-- CreateIndex
CREATE INDEX "HelpArticleFeedback_userId_createdAt_idx" ON "HelpArticleFeedback"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "HelpArticleViewDaily_day_idx" ON "HelpArticleViewDaily"("day");

-- CreateIndex
CREATE UNIQUE INDEX "HelpArticleViewDaily_articleId_day_key" ON "HelpArticleViewDaily"("articleId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "HelpFaq_slug_key" ON "HelpFaq"("slug");

-- CreateIndex
CREATE INDEX "HelpFaq_status_categoryId_sortOrder_idx" ON "HelpFaq"("status", "categoryId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyDocument_key_key" ON "PolicyDocument"("key");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyDocument_slug_key" ON "PolicyDocument"("slug");

-- CreateIndex
CREATE INDEX "PolicyDocument_status_sortOrder_idx" ON "PolicyDocument"("status", "sortOrder");

-- CreateIndex
CREATE INDEX "PolicyVersion_policyId_status_effectiveAt_idx" ON "PolicyVersion"("policyId", "status", "effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyVersion_policyId_versionNumber_key" ON "PolicyVersion"("policyId", "versionNumber");

-- CreateIndex
CREATE INDEX "PolicyAcceptance_userId_acceptedAt_idx" ON "PolicyAcceptance"("userId", "acceptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyAcceptance_policyVersionId_userId_key" ON "PolicyAcceptance"("policyVersionId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceIncident_publicId_key" ON "ServiceIncident"("publicId");

-- CreateIndex
CREATE INDEX "ServiceIncident_published_status_startedAt_idx" ON "ServiceIncident"("published", "status", "startedAt");

-- CreateIndex
CREATE INDEX "ServiceIncidentUpdate_incidentId_createdAt_idx" ON "ServiceIncidentUpdate"("incidentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicket_dedupeKey_key" ON "SupportTicket"("dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicket_idempotencyKey_key" ON "SupportTicket"("idempotencyKey");

-- CreateIndex
CREATE INDEX "SupportTicket_category_status_createdAt_idx" ON "SupportTicket"("category", "status", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicket_escalationTeam_status_idx" ON "SupportTicket"("escalationTeam", "status");

-- CreateIndex
CREATE INDEX "SupportTicket_guestEmail_createdAt_idx" ON "SupportTicket"("guestEmail", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicketMessage_ticketId_internal_createdAt_idx" ON "SupportTicketMessage"("ticketId", "internal", "createdAt");

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "SupportTicket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketMessage" ADD CONSTRAINT "SupportTicketMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketMessageRevision" ADD CONSTRAINT "SupportTicketMessageRevision_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "SupportTicketMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketAttachment" ADD CONSTRAINT "SupportTicketAttachment_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketAttachment" ADD CONSTRAINT "SupportTicketAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "SupportTicketMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketAttachment" ADD CONSTRAINT "SupportTicketAttachment_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketAssignment" ADD CONSTRAINT "SupportTicketAssignment_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketEvent" ADD CONSTRAINT "SupportTicketEvent_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketSatisfaction" ADD CONSTRAINT "SupportTicketSatisfaction_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketSatisfaction" ADD CONSTRAINT "SupportTicketSatisfaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpCategory" ADD CONSTRAINT "HelpCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "HelpCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticle" ADD CONSTRAINT "HelpArticle_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "HelpCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticle" ADD CONSTRAINT "HelpArticle_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleVersion" ADD CONSTRAINT "HelpArticleVersion_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleVersion" ADD CONSTRAINT "HelpArticleVersion_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleVersion" ADD CONSTRAINT "HelpArticleVersion_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleTag" ADD CONSTRAINT "HelpArticleTag_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleTag" ADD CONSTRAINT "HelpArticleTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "HelpTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleRelation" ADD CONSTRAINT "HelpArticleRelation_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleRelation" ADD CONSTRAINT "HelpArticleRelation_relatedId_fkey" FOREIGN KEY ("relatedId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleFeedback" ADD CONSTRAINT "HelpArticleFeedback_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleFeedback" ADD CONSTRAINT "HelpArticleFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpArticleViewDaily" ADD CONSTRAINT "HelpArticleViewDaily_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpFaq" ADD CONSTRAINT "HelpFaq_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "HelpCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpFaq" ADD CONSTRAINT "HelpFaq_relatedArticleId_fkey" FOREIGN KEY ("relatedArticleId") REFERENCES "HelpArticle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyVersion" ADD CONSTRAINT "PolicyVersion_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "PolicyDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyVersion" ADD CONSTRAINT "PolicyVersion_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyVersion" ADD CONSTRAINT "PolicyVersion_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyAcceptance" ADD CONSTRAINT "PolicyAcceptance_policyVersionId_fkey" FOREIGN KEY ("policyVersionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyAcceptance" ADD CONSTRAINT "PolicyAcceptance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CookieConsent" ADD CONSTRAINT "CookieConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceIncidentUpdate" ADD CONSTRAINT "ServiceIncidentUpdate_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "ServiceIncident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B11 data migration (non-destructive): legacy B10 ticket states/categories
-- map onto the B11 lifecycle; rows and messages are preserved. The B10
-- lowercase status CHECK is replaced by the B11 lifecycle CHECK below.
ALTER TABLE "SupportTicket" DROP CONSTRAINT IF EXISTS "SupportTicket_status_check";
ALTER TABLE "SupportTicket" DROP CONSTRAINT IF EXISTS "SupportTicket_priority_check";
UPDATE "SupportTicket" SET "status" = CASE "status"
  WHEN 'open' THEN 'OPEN' WHEN 'pending' THEN 'WAITING_USER'
  WHEN 'resolved' THEN 'RESOLVED' WHEN 'closed' THEN 'CLOSED'
  ELSE "status" END;
UPDATE "SupportTicket" SET "category" = 'other' WHERE "category" = 'general';
UPDATE "SupportTicketMessage" SET "kind" = 'internal_note', "updatedAt" = "createdAt"
  WHERE "internal" = true;
UPDATE "SupportTicketMessage" SET "updatedAt" = "createdAt" WHERE "updatedAt" IS NULL;

-- B11 constraints: string-enum CHECKs, exactly-one-owner, partial uniques.
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_status_check"
  CHECK ("status" IN ('OPEN','ASSIGNED','IN_PROGRESS','WAITING_USER','WAITING_INTERNAL','RESOLVED','CLOSED'));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_priority_check"
  CHECK ("priority" IN ('low','normal','high','critical'));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_category_check"
  CHECK ("category" IN ('account','security','learning','project','review','portfolio','recruitment','technical','privacy','bug','feature','other'));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_owner_check"
  CHECK (("requesterId" IS NOT NULL) <> ("guestEmail" IS NOT NULL));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_escalation_check"
  CHECK ("escalationTeam" IS NULL OR "escalationTeam" IN ('security','admin','curriculum','engineering','recruitment','moderation','privacy'));
ALTER TABLE "SupportTicketMessage" ADD CONSTRAINT "SupportTicketMessage_kind_check"
  CHECK ("kind" IN ('reply','internal_note','system'));
ALTER TABLE "SupportTicketMessage" ADD CONSTRAINT "SupportTicketMessage_internal_check"
  CHECK (("kind" = 'internal_note') = ("internal" = true));
ALTER TABLE "SupportTicketSatisfaction" ADD CONSTRAINT "SupportTicketSatisfaction_rating_check"
  CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "HelpCategory" ADD CONSTRAINT "HelpCategory_status_check"
  CHECK ("status" IN ('active','archived'));
ALTER TABLE "HelpCategory" ADD CONSTRAINT "HelpCategory_parent_check"
  CHECK ("parentId" IS NULL OR "parentId" <> "id");
ALTER TABLE "HelpArticle" ADD CONSTRAINT "HelpArticle_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','ARCHIVED'));
ALTER TABLE "HelpArticleVersion" ADD CONSTRAINT "HelpArticleVersion_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','SUPERSEDED','ARCHIVED'));
ALTER TABLE "HelpFaq" ADD CONSTRAINT "HelpFaq_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','ARCHIVED'));
ALTER TABLE "HelpArticleRelation" ADD CONSTRAINT "HelpArticleRelation_self_check"
  CHECK ("articleId" <> "relatedId");
ALTER TABLE "HelpArticleFeedback" ADD CONSTRAINT "HelpArticleFeedback_owner_check"
  CHECK (("userId" IS NOT NULL) <> ("guestKeyHash" IS NOT NULL));
ALTER TABLE "PolicyDocument" ADD CONSTRAINT "PolicyDocument_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','ARCHIVED'));
ALTER TABLE "PolicyDocument" ADD CONSTRAINT "PolicyDocument_acceptance_check"
  CHECK ("acceptanceKind" IN ('contractual','privacy_notice','optional','none'));
ALTER TABLE "PolicyVersion" ADD CONSTRAINT "PolicyVersion_status_check"
  CHECK ("status" IN ('DRAFT','IN_REVIEW','PUBLISHED','SUPERSEDED','ARCHIVED'));
ALTER TABLE "ServiceIncident" ADD CONSTRAINT "ServiceIncident_status_check"
  CHECK ("status" IN ('investigating','identified','monitoring','resolved','maintenance_scheduled','maintenance_in_progress','completed'));
ALTER TABLE "ServiceIncident" ADD CONSTRAINT "ServiceIncident_severity_check"
  CHECK ("severity" IN ('minor','major','critical','maintenance'));

CREATE UNIQUE INDEX "HelpArticleVersion_one_draft_idx"
  ON "HelpArticleVersion" ("articleId") WHERE "status" = 'DRAFT';
CREATE UNIQUE INDEX "PolicyVersion_one_draft_idx"
  ON "PolicyVersion" ("policyId") WHERE "status" IN ('DRAFT','IN_REVIEW');
CREATE UNIQUE INDEX "HelpArticleFeedback_user_idx"
  ON "HelpArticleFeedback" ("articleId", "userId") WHERE "userId" IS NOT NULL;
CREATE UNIQUE INDEX "HelpArticleFeedback_guest_idx"
  ON "HelpArticleFeedback" ("articleId", "guestKeyHash") WHERE "guestKeyHash" IS NOT NULL;
CREATE INDEX "SupportTicket_queue_idx"
  ON "SupportTicket" ("status", "priority", "createdAt")
  WHERE "status" NOT IN ('RESOLVED','CLOSED');

-- B11 full-text search (B01 pattern): weighted generated tsvector + GIN.
-- Article vector covers the PUBLISHED snapshot only (draft lives in the
-- version row), so drafts can never surface in public search.
ALTER TABLE "HelpArticle" DROP COLUMN "searchVector";
ALTER TABLE "HelpArticle" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("searchText",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("summary",'') || ' ' || coalesce("bodyText",'')), 'C')
  ) STORED;
ALTER TABLE "HelpFaq" DROP COLUMN "searchVector";
ALTER TABLE "HelpFaq" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("question",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("answer",'')), 'C')
  ) STORED;
ALTER TABLE "PolicyVersion" DROP COLUMN "searchVector";
ALTER TABLE "PolicyVersion" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("summary",'') || ' ' || coalesce("bodyText",'')), 'C')
  ) STORED;
CREATE INDEX "HelpArticle_searchVector_idx" ON "HelpArticle" USING GIN ("searchVector");
CREATE INDEX "HelpArticle_title_trgm_idx" ON "HelpArticle" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "HelpFaq_searchVector_idx" ON "HelpFaq" USING GIN ("searchVector");
CREATE INDEX "PolicyVersion_searchVector_idx" ON "PolicyVersion" USING GIN ("searchVector");

-- Append-only history + published-version immutability (tamper-evident
-- against application bugs; a DB superuser can still bypass, as in B10).
CREATE OR REPLACE FUNCTION aptiverse_b11_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'append-only table: % on % is not allowed', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "SupportTicketEvent_append_only" BEFORE UPDATE OR DELETE ON "SupportTicketEvent"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b11_append_only();
CREATE TRIGGER "PolicyAcceptance_append_only" BEFORE UPDATE OR DELETE ON "PolicyAcceptance"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b11_append_only();
CREATE TRIGGER "SupportTicketAssignment_append_only" BEFORE UPDATE OR DELETE ON "SupportTicketAssignment"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b11_append_only();

CREATE OR REPLACE FUNCTION aptiverse_b11_version_immutable() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IN ('PUBLISHED','SUPERSEDED') THEN
    IF NEW."title" IS DISTINCT FROM OLD."title"
       OR NEW."summary" IS DISTINCT FROM OLD."summary"
       OR NEW."body" IS DISTINCT FROM OLD."body"
       OR NEW."bodyText" IS DISTINCT FROM OLD."bodyText" THEN
      RAISE EXCEPTION 'published version content is immutable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "HelpArticleVersion_immutable" BEFORE UPDATE ON "HelpArticleVersion"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b11_version_immutable();
CREATE TRIGGER "PolicyVersion_immutable" BEFORE UPDATE ON "PolicyVersion"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b11_version_immutable();
