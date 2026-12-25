-- B00 foundation hardening (non-destructive): indexes, updatedAt columns,
-- Account provider uniqueness, ReviewFeedback.author foreign key.
-- No tables dropped/renamed, no columns dropped, no data rewritten.
--
-- RISK NOTE (ReviewFeedback.authorId FK): authorId previously had no FK.
-- Application code always writes the authenticated reviewer's user id
-- (apps/api/src/modules/phase2/routes.ts), so orphan rows are not expected.
-- If any orphan exists, ADD CONSTRAINT below will fail and the whole
-- migration transaction rolls back (no partial state). Pre-check before
-- applying to a database with real data:
--   SELECT count(*) FROM "ReviewFeedback" f
--   LEFT JOIN "User" u ON u."id" = f."authorId" WHERE u."id" IS NULL;
-- Resolve orphans (reassign or delete those feedback rows) and re-run.
--
-- Submission.reviewer onDelete is now explicit SetNull in schema.prisma;
-- the init migration already created that FK as ON DELETE SET NULL, so no
-- SQL change is required for it here.

-- AlterTable: updatedAt on models that lacked it. DEFAULT CURRENT_TIMESTAMP
-- backfills existing rows; Prisma @updatedAt maintains it on writes.
ALTER TABLE "LearningPath" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Topic" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Collection" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "ResourceSubmission" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "ContributionTask" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "TaskClaim" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "SkillEvidence" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "Account"("providerId", "accountId");
CREATE INDEX "Topic_pathId_position_idx" ON "Topic"("pathId", "position");
CREATE INDEX "Resource_status_idx" ON "Resource"("status");
CREATE INDEX "Collection_userId_idx" ON "Collection"("userId");
CREATE INDEX "ResourceSubmission_userId_status_idx" ON "ResourceSubmission"("userId", "status");
CREATE INDEX "TaskClaim_status_idx" ON "TaskClaim"("status");
CREATE INDEX "Submission_reviewerId_status_idx" ON "Submission"("reviewerId", "status");
CREATE INDEX "Submission_status_createdAt_idx" ON "Submission"("status", "createdAt");
CREATE INDEX "ReviewFeedback_submissionId_idx" ON "ReviewFeedback"("submissionId");
CREATE INDEX "ReviewFeedback_authorId_idx" ON "ReviewFeedback"("authorId");
CREATE INDEX "SkillEvidence_taskId_idx" ON "SkillEvidence"("taskId");

-- AddForeignKey
ALTER TABLE "ReviewFeedback" ADD CONSTRAINT "ReviewFeedback_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
