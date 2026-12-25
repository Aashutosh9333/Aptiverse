-- B12 Community/Discussions (P33/P34): additive, non-destructive.
-- 22 new tables + ContentReport discussion targets. Six modes only
-- (question|discussion|article|showcase|code-feedback|resource); poll is
-- attachable, announcement is a pinned-discussion flag. Community
-- reputation ledger is separate from B01/B03/B04 indicators.

-- AlterTable
ALTER TABLE "ContentReport" ADD COLUMN     "targetPostId" TEXT,
ADD COLUMN     "targetThreadId" TEXT;

-- CreateTable
CREATE TABLE "DiscussionCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "icon" TEXT NOT NULL DEFAULT 'message-circle',
    "position" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscussionCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityTag" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionThread" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'published',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "codeLanguage" TEXT,
    "codeSnippet" TEXT,
    "codeFilename" TEXT,
    "projectId" TEXT,
    "score" INTEGER NOT NULL DEFAULT 0,
    "answerCount" INTEGER NOT NULL DEFAULT 0,
    "commentCount" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedPostId" TEXT,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "announcement" BOOLEAN NOT NULL DEFAULT false,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "restricted" BOOLEAN NOT NULL DEFAULT false,
    "searchText" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMP(3),
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "removedById" TEXT,
    "removalReason" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "DiscussionThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionThreadTag" (
    "threadId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DiscussionThreadTag_pkey" PRIMARY KEY ("threadId","tagId")
);

-- CreateTable
CREATE TABLE "DiscussionRevision" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "editedById" TEXT NOT NULL,
    "editReason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionPost" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "parentPostId" TEXT,
    "authorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'COMMENT',
    "body" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'published',
    "score" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "editedAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "removedById" TEXT,
    "removalReason" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscussionPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionPostRevision" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "editedById" TEXT NOT NULL,
    "editReason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionPostRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThreadVote" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ThreadVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostVote" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PostVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcceptedAnswerHistory" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "postId" TEXT,
    "previousPostId" TEXT,
    "action" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcceptedAnswerHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionBookmark" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionBookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionSubscription" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'all',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscussionSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TopicFollow" (
    "id" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TopicFollow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeveloperFollow" (
    "id" TEXT NOT NULL,
    "followerId" TEXT NOT NULL,
    "followingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeveloperFollow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionPoll" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "selectionMode" TEXT NOT NULL DEFAULT 'single',
    "closesAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscussionPoll_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PollOption" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PollOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PollVote" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PollVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityReputationEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "actorId" TEXT,
    "kind" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityReputationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionMention" (
    "id" TEXT NOT NULL,
    "threadId" TEXT,
    "postId" TEXT,
    "mentionedUserId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionMention_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionViewDaily" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DiscussionViewDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionAttachment" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "uploaderId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionModerationEvent" (
    "id" TEXT NOT NULL,
    "threadId" TEXT,
    "postId" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscussionModerationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionCategory_slug_key" ON "DiscussionCategory"("slug");

-- CreateIndex
CREATE INDEX "DiscussionCategory_status_position_idx" ON "DiscussionCategory"("status", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityTag_slug_key" ON "CommunityTag"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionThread_slug_key" ON "DiscussionThread"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionThread_acceptedPostId_key" ON "DiscussionThread"("acceptedPostId");

-- CreateIndex
CREATE INDEX "DiscussionThread_status_pinned_lastActivityAt_idx" ON "DiscussionThread"("status", "pinned", "lastActivityAt");

-- CreateIndex
CREATE INDEX "DiscussionThread_status_type_lastActivityAt_idx" ON "DiscussionThread"("status", "type", "lastActivityAt");

-- CreateIndex
CREATE INDEX "DiscussionThread_categoryId_status_lastActivityAt_idx" ON "DiscussionThread"("categoryId", "status", "lastActivityAt");

-- CreateIndex
CREATE INDEX "DiscussionThread_authorId_status_createdAt_idx" ON "DiscussionThread"("authorId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionThread_status_score_idx" ON "DiscussionThread"("status", "score");

-- CreateIndex
CREATE INDEX "DiscussionThread_status_viewCount_idx" ON "DiscussionThread"("status", "viewCount");

-- CreateIndex
CREATE INDEX "DiscussionThreadTag_tagId_threadId_idx" ON "DiscussionThreadTag"("tagId", "threadId");

-- CreateIndex
CREATE INDEX "DiscussionRevision_threadId_createdAt_idx" ON "DiscussionRevision"("threadId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionRevision_threadId_versionNumber_key" ON "DiscussionRevision"("threadId", "versionNumber");

-- CreateIndex
CREATE INDEX "DiscussionPost_threadId_kind_createdAt_idx" ON "DiscussionPost"("threadId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionPost_threadId_parentPostId_createdAt_idx" ON "DiscussionPost"("threadId", "parentPostId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionPost_authorId_status_createdAt_idx" ON "DiscussionPost"("authorId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionPostRevision_postId_createdAt_idx" ON "DiscussionPostRevision"("postId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionPostRevision_postId_versionNumber_key" ON "DiscussionPostRevision"("postId", "versionNumber");

-- CreateIndex
CREATE INDEX "ThreadVote_userId_createdAt_idx" ON "ThreadVote"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ThreadVote_threadId_userId_key" ON "ThreadVote"("threadId", "userId");

-- CreateIndex
CREATE INDEX "PostVote_userId_createdAt_idx" ON "PostVote"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PostVote_postId_userId_key" ON "PostVote"("postId", "userId");

-- CreateIndex
CREATE INDEX "AcceptedAnswerHistory_threadId_createdAt_idx" ON "AcceptedAnswerHistory"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionBookmark_userId_createdAt_idx" ON "DiscussionBookmark"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionBookmark_threadId_userId_key" ON "DiscussionBookmark"("threadId", "userId");

-- CreateIndex
CREATE INDEX "DiscussionSubscription_userId_level_idx" ON "DiscussionSubscription"("userId", "level");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionSubscription_threadId_userId_key" ON "DiscussionSubscription"("threadId", "userId");

-- CreateIndex
CREATE INDEX "TopicFollow_userId_createdAt_idx" ON "TopicFollow"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TopicFollow_tagId_userId_key" ON "TopicFollow"("tagId", "userId");

-- CreateIndex
CREATE INDEX "DeveloperFollow_followingId_createdAt_idx" ON "DeveloperFollow"("followingId", "createdAt");

-- CreateIndex
CREATE INDEX "DeveloperFollow_followerId_createdAt_idx" ON "DeveloperFollow"("followerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DeveloperFollow_followerId_followingId_key" ON "DeveloperFollow"("followerId", "followingId");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionPoll_threadId_key" ON "DiscussionPoll"("threadId");

-- CreateIndex
CREATE UNIQUE INDEX "PollOption_pollId_position_key" ON "PollOption"("pollId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PollOption_pollId_label_key" ON "PollOption"("pollId", "label");

-- CreateIndex
CREATE INDEX "PollVote_pollId_userId_idx" ON "PollVote"("pollId", "userId");

-- CreateIndex
CREATE INDEX "PollVote_optionId_idx" ON "PollVote"("optionId");

-- CreateIndex
CREATE UNIQUE INDEX "PollVote_userId_optionId_key" ON "PollVote"("userId", "optionId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityReputationEvent_sourceKey_key" ON "CommunityReputationEvent"("sourceKey");

-- CreateIndex
CREATE INDEX "CommunityReputationEvent_userId_createdAt_idx" ON "CommunityReputationEvent"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityReputationEvent_sourceType_sourceId_idx" ON "CommunityReputationEvent"("sourceType", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionMention_sourceKey_key" ON "DiscussionMention"("sourceKey");

-- CreateIndex
CREATE INDEX "DiscussionMention_mentionedUserId_createdAt_idx" ON "DiscussionMention"("mentionedUserId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionMention_threadId_idx" ON "DiscussionMention"("threadId");

-- CreateIndex
CREATE INDEX "DiscussionMention_postId_idx" ON "DiscussionMention"("postId");

-- CreateIndex
CREATE INDEX "DiscussionViewDaily_day_idx" ON "DiscussionViewDaily"("day");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionViewDaily_threadId_day_key" ON "DiscussionViewDaily"("threadId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DiscussionAttachment_storageKey_key" ON "DiscussionAttachment"("storageKey");

-- CreateIndex
CREATE INDEX "DiscussionAttachment_threadId_createdAt_idx" ON "DiscussionAttachment"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionModerationEvent_threadId_createdAt_idx" ON "DiscussionModerationEvent"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionModerationEvent_postId_createdAt_idx" ON "DiscussionModerationEvent"("postId", "createdAt");

-- CreateIndex
CREATE INDEX "ContentReport_targetThreadId_status_idx" ON "ContentReport"("targetThreadId", "status");

-- CreateIndex
CREATE INDEX "ContentReport_targetPostId_status_idx" ON "ContentReport"("targetPostId", "status");

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetThreadId_fkey" FOREIGN KEY ("targetThreadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetPostId_fkey" FOREIGN KEY ("targetPostId") REFERENCES "DiscussionPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "DiscussionCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_acceptedPostId_fkey" FOREIGN KEY ("acceptedPostId") REFERENCES "DiscussionPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThreadTag" ADD CONSTRAINT "DiscussionThreadTag_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThreadTag" ADD CONSTRAINT "DiscussionThreadTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "CommunityTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionRevision" ADD CONSTRAINT "DiscussionRevision_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionRevision" ADD CONSTRAINT "DiscussionRevision_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_parentPostId_fkey" FOREIGN KEY ("parentPostId") REFERENCES "DiscussionPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPostRevision" ADD CONSTRAINT "DiscussionPostRevision_postId_fkey" FOREIGN KEY ("postId") REFERENCES "DiscussionPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPostRevision" ADD CONSTRAINT "DiscussionPostRevision_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThreadVote" ADD CONSTRAINT "ThreadVote_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThreadVote" ADD CONSTRAINT "ThreadVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostVote" ADD CONSTRAINT "PostVote_postId_fkey" FOREIGN KEY ("postId") REFERENCES "DiscussionPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostVote" ADD CONSTRAINT "PostVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcceptedAnswerHistory" ADD CONSTRAINT "AcceptedAnswerHistory_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcceptedAnswerHistory" ADD CONSTRAINT "AcceptedAnswerHistory_postId_fkey" FOREIGN KEY ("postId") REFERENCES "DiscussionPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcceptedAnswerHistory" ADD CONSTRAINT "AcceptedAnswerHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionBookmark" ADD CONSTRAINT "DiscussionBookmark_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionBookmark" ADD CONSTRAINT "DiscussionBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionSubscription" ADD CONSTRAINT "DiscussionSubscription_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionSubscription" ADD CONSTRAINT "DiscussionSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicFollow" ADD CONSTRAINT "TopicFollow_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "CommunityTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicFollow" ADD CONSTRAINT "TopicFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeveloperFollow" ADD CONSTRAINT "DeveloperFollow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeveloperFollow" ADD CONSTRAINT "DeveloperFollow_followingId_fkey" FOREIGN KEY ("followingId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPoll" ADD CONSTRAINT "DiscussionPoll_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionPoll" ADD CONSTRAINT "DiscussionPoll_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollOption" ADD CONSTRAINT "PollOption_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "DiscussionPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollVote" ADD CONSTRAINT "PollVote_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "DiscussionPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollVote" ADD CONSTRAINT "PollVote_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "PollOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollVote" ADD CONSTRAINT "PollVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReputationEvent" ADD CONSTRAINT "CommunityReputationEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReputationEvent" ADD CONSTRAINT "CommunityReputationEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionMention" ADD CONSTRAINT "DiscussionMention_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionMention" ADD CONSTRAINT "DiscussionMention_postId_fkey" FOREIGN KEY ("postId") REFERENCES "DiscussionPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionMention" ADD CONSTRAINT "DiscussionMention_mentionedUserId_fkey" FOREIGN KEY ("mentionedUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionMention" ADD CONSTRAINT "DiscussionMention_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionViewDaily" ADD CONSTRAINT "DiscussionViewDaily_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionAttachment" ADD CONSTRAINT "DiscussionAttachment_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionAttachment" ADD CONSTRAINT "DiscussionAttachment_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionModerationEvent" ADD CONSTRAINT "DiscussionModerationEvent_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "DiscussionThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionModerationEvent" ADD CONSTRAINT "DiscussionModerationEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B12 constraints: string-enum CHECKs + domain invariants.
ALTER TABLE "DiscussionCategory" ADD CONSTRAINT "DiscussionCategory_status_check"
  CHECK ("status" IN ('active','archived'));
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_type_check"
  CHECK ("type" IN ('question','discussion','article','showcase','code-feedback','resource'));
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_status_check"
  CHECK ("status" IN ('draft','published','archived','removed','deleted'));
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_counts_check"
  CHECK ("answerCount" >= 0 AND "commentCount" >= 0 AND "viewCount" >= 0);
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_announcement_check"
  CHECK ("announcement" = FALSE OR "pinned" = TRUE);
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_kind_check"
  CHECK ("kind" IN ('ANSWER','COMMENT'));
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_status_check"
  CHECK ("status" IN ('published','removed','deleted'));
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_parent_check"
  CHECK ("parentPostId" IS NULL OR "parentPostId" <> "id");
ALTER TABLE "DiscussionPost" ADD CONSTRAINT "DiscussionPost_answer_toplevel_check"
  CHECK ("kind" <> 'ANSWER' OR "parentPostId" IS NULL);
ALTER TABLE "ThreadVote" ADD CONSTRAINT "ThreadVote_value_check"
  CHECK ("value" IN (-1, 1));
ALTER TABLE "PostVote" ADD CONSTRAINT "PostVote_value_check"
  CHECK ("value" IN (-1, 1));
ALTER TABLE "AcceptedAnswerHistory" ADD CONSTRAINT "AcceptedAnswerHistory_action_check"
  CHECK ("action" IN ('accepted','cleared'));
ALTER TABLE "DiscussionSubscription" ADD CONSTRAINT "DiscussionSubscription_level_check"
  CHECK ("level" IN ('all','answers','mentions','none'));
ALTER TABLE "DeveloperFollow" ADD CONSTRAINT "DeveloperFollow_self_check"
  CHECK ("followerId" <> "followingId");
ALTER TABLE "DiscussionPoll" ADD CONSTRAINT "DiscussionPoll_selection_check"
  CHECK ("selectionMode" IN ('single','multiple'));
ALTER TABLE "CommunityReputationEvent" ADD CONSTRAINT "CommunityReputationEvent_points_check"
  CHECK ("points" <> 0 AND "points" BETWEEN -10 AND 10);
ALTER TABLE "CommunityReputationEvent" ADD CONSTRAINT "CommunityReputationEvent_kind_check"
  CHECK ("kind" IN ('upvote_received','downvote_received','accepted_answer','upvote_removed','downvote_removed','accepted_removed'));
ALTER TABLE "DiscussionAttachment" ADD CONSTRAINT "DiscussionAttachment_status_check"
  CHECK ("status" IN ('active','removed'));
ALTER TABLE "DiscussionViewDaily" ADD CONSTRAINT "DiscussionViewDaily_views_check"
  CHECK ("views" >= 0);

-- B12 full-text search (B01 pattern): weighted generated tsvector + GIN.
-- Draft/removed/deleted/restricted rows are excluded by every query's
-- status predicate, so non-public content can never surface in search.
ALTER TABLE "DiscussionThread" DROP COLUMN "searchVector";
ALTER TABLE "DiscussionThread" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("searchText",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("summary",'') || ' ' || coalesce("body",'')), 'C')
  ) STORED;
CREATE INDEX "DiscussionThread_searchVector_idx" ON "DiscussionThread" USING GIN ("searchVector");
CREATE INDEX "DiscussionThread_title_trgm_idx" ON "DiscussionThread" USING GIN ("title" gin_trgm_ops);

-- Append-only history/ledger (tamper-evident against application bugs;
-- a DB superuser can still bypass, as in B10/B11). Reputation events and
-- revisions are never edited or deleted by the application.
CREATE OR REPLACE FUNCTION aptiverse_b12_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'append-only table: % on % is not allowed', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "DiscussionRevision_append_only" BEFORE UPDATE OR DELETE ON "DiscussionRevision"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b12_append_only();
CREATE TRIGGER "DiscussionPostRevision_append_only" BEFORE UPDATE OR DELETE ON "DiscussionPostRevision"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b12_append_only();
CREATE TRIGGER "AcceptedAnswerHistory_append_only" BEFORE UPDATE OR DELETE ON "AcceptedAnswerHistory"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b12_append_only();
CREATE TRIGGER "CommunityReputationEvent_append_only" BEFORE UPDATE OR DELETE ON "CommunityReputationEvent"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b12_append_only();
CREATE TRIGGER "DiscussionModerationEvent_append_only" BEFORE UPDATE OR DELETE ON "DiscussionModerationEvent"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b12_append_only();
