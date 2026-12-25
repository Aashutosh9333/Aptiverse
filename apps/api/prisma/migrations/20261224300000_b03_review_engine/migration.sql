-- B03 Review Queue & Unified Review Engine (additive, non-destructive; 41 -> 51 models)
-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "dedupeKey" TEXT,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'general';

-- AlterTable
ALTER TABLE "ReviewFeedback" ADD COLUMN     "criterionResultId" TEXT,
ADD COLUMN     "reviewId" TEXT,
ADD COLUMN     "reviewRequestId" TEXT,
ADD COLUMN     "revisionN" INTEGER,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "visibility" TEXT NOT NULL DEFAULT 'published';

-- AlterTable
ALTER TABLE "SkillEvidence" ADD COLUMN     "criteriaTotal" INTEGER,
ADD COLUMN     "reviewId" TEXT,
ADD COLUMN     "reviewRequestId" TEXT,
ADD COLUMN     "totalScore" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "ReviewRubric" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewRubric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewRubricVersion" (
    "id" TEXT NOT NULL,
    "rubricId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'published',
    "passThreshold" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewRubricVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewRubricCriterion" (
    "id" TEXT NOT NULL,
    "rubricVersionId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "maxScore" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "feedbackRequired" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,

    CONSTRAINT "ReviewRubricCriterion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewRequest" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "revisionN" INTEGER NOT NULL,
    "domain" TEXT NOT NULL,
    "contributorId" TEXT NOT NULL,
    "rubricVersionId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "outcome" TEXT,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewAssignment" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "assignedById" TEXT,
    "source" TEXT NOT NULL DEFAULT 'SELF_CLAIM',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "reason" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "summary" TEXT NOT NULL DEFAULT '',
    "outcome" TEXT,
    "totalScore" DOUBLE PRECISION,
    "finalizedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewCriterionResult" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "criterionId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewCriterionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewDecision" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "decidedById" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "reason" TEXT,
    "totalScore" DOUBLE PRECISION NOT NULL,
    "criteriaPassed" INTEGER NOT NULL,
    "criteriaTotal" INTEGER NOT NULL,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewActivity" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "actorId" TEXT,
    "type" TEXT NOT NULL,
    "metadata" JSONB,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewerProfile" (
    "userId" TEXT NOT NULL,
    "available" BOOLEAN NOT NULL DEFAULT true,
    "capacity" INTEGER NOT NULL DEFAULT 5,
    "expertise" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRubric_domain_key" ON "ReviewRubric"("domain");

-- CreateIndex
CREATE INDEX "ReviewRubricVersion_status_idx" ON "ReviewRubricVersion"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRubricVersion_rubricId_version_key" ON "ReviewRubricVersion"("rubricId", "version");

-- CreateIndex
CREATE INDEX "ReviewRubricCriterion_rubricVersionId_position_idx" ON "ReviewRubricCriterion"("rubricVersionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRubricCriterion_rubricVersionId_key_key" ON "ReviewRubricCriterion"("rubricVersionId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRubricCriterion_rubricVersionId_position_key" ON "ReviewRubricCriterion"("rubricVersionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRequest_revisionId_key" ON "ReviewRequest"("revisionId");

-- CreateIndex
CREATE INDEX "ReviewRequest_status_createdAt_idx" ON "ReviewRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ReviewRequest_status_dueAt_idx" ON "ReviewRequest"("status", "dueAt");

-- CreateIndex
CREATE INDEX "ReviewRequest_domain_status_createdAt_idx" ON "ReviewRequest"("domain", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ReviewRequest_contributorId_status_idx" ON "ReviewRequest"("contributorId", "status");

-- CreateIndex
CREATE INDEX "ReviewRequest_submissionId_revisionN_idx" ON "ReviewRequest"("submissionId", "revisionN");

-- CreateIndex
CREATE INDEX "ReviewAssignment_reviewerId_status_idx" ON "ReviewAssignment"("reviewerId", "status");

-- CreateIndex
CREATE INDEX "ReviewAssignment_reviewRequestId_status_idx" ON "ReviewAssignment"("reviewRequestId", "status");

-- CreateIndex
CREATE INDEX "ReviewAssignment_status_expiresAt_idx" ON "ReviewAssignment"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Review_assignmentId_key" ON "Review"("assignmentId");

-- CreateIndex
CREATE INDEX "Review_reviewerId_status_idx" ON "Review"("reviewerId", "status");

-- CreateIndex
CREATE INDEX "Review_reviewRequestId_status_idx" ON "Review"("reviewRequestId", "status");

-- CreateIndex
CREATE INDEX "ReviewCriterionResult_criterionId_idx" ON "ReviewCriterionResult"("criterionId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewCriterionResult_reviewId_criterionId_key" ON "ReviewCriterionResult"("reviewId", "criterionId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewDecision_reviewRequestId_key" ON "ReviewDecision"("reviewRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewDecision_reviewId_key" ON "ReviewDecision"("reviewId");

-- CreateIndex
CREATE INDEX "ReviewDecision_decidedById_decidedAt_idx" ON "ReviewDecision"("decidedById", "decidedAt");

-- CreateIndex
CREATE INDEX "ReviewDecision_outcome_decidedAt_idx" ON "ReviewDecision"("outcome", "decidedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewActivity_dedupeKey_key" ON "ReviewActivity"("dedupeKey");

-- CreateIndex
CREATE INDEX "ReviewActivity_reviewRequestId_createdAt_idx" ON "ReviewActivity"("reviewRequestId", "createdAt");

-- CreateIndex
CREATE INDEX "ReviewActivity_actorId_createdAt_idx" ON "ReviewActivity"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "ReviewActivity_type_createdAt_idx" ON "ReviewActivity"("type", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ReviewFeedback_reviewRequestId_createdAt_idx" ON "ReviewFeedback"("reviewRequestId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SkillEvidence_reviewRequestId_key" ON "SkillEvidence"("reviewRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "SkillEvidence_reviewId_key" ON "SkillEvidence"("reviewId");

-- AddForeignKey
ALTER TABLE "ReviewFeedback" ADD CONSTRAINT "ReviewFeedback_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewFeedback" ADD CONSTRAINT "ReviewFeedback_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewFeedback" ADD CONSTRAINT "ReviewFeedback_criterionResultId_fkey" FOREIGN KEY ("criterionResultId") REFERENCES "ReviewCriterionResult"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRubricVersion" ADD CONSTRAINT "ReviewRubricVersion_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "ReviewRubric"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRubricCriterion" ADD CONSTRAINT "ReviewRubricCriterion_rubricVersionId_fkey" FOREIGN KEY ("rubricVersionId") REFERENCES "ReviewRubricVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "SubmissionRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_rubricVersionId_fkey" FOREIGN KEY ("rubricVersionId") REFERENCES "ReviewRubricVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "ReviewAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewCriterionResult" ADD CONSTRAINT "ReviewCriterionResult_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewCriterionResult" ADD CONSTRAINT "ReviewCriterionResult_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "ReviewRubricCriterion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewActivity" ADD CONSTRAINT "ReviewActivity_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewActivity" ADD CONSTRAINT "ReviewActivity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewerProfile" ADD CONSTRAINT "ReviewerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- B03 check constraints (free-string enums, B01/B02 style)
ALTER TABLE "ReviewRubricVersion" ADD CONSTRAINT "ReviewRubricVersion_status_check" CHECK ("status" IN ('draft','published','archived'));
ALTER TABLE "ReviewRubricVersion" ADD CONSTRAINT "ReviewRubricVersion_threshold_check" CHECK ("passThreshold" >= 0 AND "passThreshold" <= 100);
ALTER TABLE "ReviewRubricCriterion" ADD CONSTRAINT "ReviewRubricCriterion_weight_check" CHECK ("weight" > 0 AND "maxScore" > 0);
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_domain_check" CHECK ("domain" IN ('contribution','project'));
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_status_check" CHECK ("status" IN ('PENDING','ASSIGNED','IN_REVIEW','DECIDED','CANCELLED','EXPIRED'));
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_outcome_check" CHECK ("outcome" IS NULL OR "outcome" IN ('ACCEPTED','CHANGES_REQUESTED','REJECTED'));
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_decided_outcome_check" CHECK (("status" = 'DECIDED') = ("outcome" IS NOT NULL));
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_status_check" CHECK ("status" IN ('ACTIVE','RELEASED','REASSIGNED','EXPIRED','COMPLETED','CANCELLED'));
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_source_check" CHECK ("source" IN ('SELF_CLAIM','MANUAL','REASSIGN'));
ALTER TABLE "Review" ADD CONSTRAINT "Review_status_check" CHECK ("status" IN ('DRAFT','FINALIZED','SUPERSEDED'));
ALTER TABLE "Review" ADD CONSTRAINT "Review_outcome_check" CHECK ("outcome" IS NULL OR "outcome" IN ('ACCEPTED','CHANGES_REQUESTED','REJECTED'));
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_outcome_check" CHECK ("outcome" IN ('ACCEPTED','CHANGES_REQUESTED','REJECTED'));
ALTER TABLE "ReviewFeedback" ADD CONSTRAINT "ReviewFeedback_visibility_check" CHECK ("visibility" IN ('draft','published'));
ALTER TABLE "ReviewerProfile" ADD CONSTRAINT "ReviewerProfile_capacity_check" CHECK ("capacity" >= 1 AND "capacity" <= 20);

-- Exactly one ACTIVE assignment per review request (race backstop for
-- concurrent claims; Prisma cannot express partial uniques).
CREATE UNIQUE INDEX "ReviewAssignment_one_active_per_request"
  ON "ReviewAssignment" ("reviewRequestId") WHERE "status" = 'ACTIVE';

-- B03 reference rubrics v1 (immutable published versions; seed re-asserts
-- idempotently and never overwrites criteria).
INSERT INTO "ReviewRubric" ("id","domain","title","description","createdAt","updatedAt") VALUES ('rubric-contribution','contribution','Open Source Contribution Rubric','Acceptance criteria for contribution-task revisions (P09/P11). All required criteria must pass.',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricVersion" ("id","rubricId","version","status","passThreshold","publishedAt","createdAt") VALUES ('rubric-contribution-v1','rubric-contribution',1,'published',100,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-01','rubric-contribution-v1','ac-01','Requirements implemented','The task brief and acceptance criteria are fully implemented.',true,1,1,true,1) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-02','rubric-contribution-v1','ac-02','Code quality & typing','Code is readable, typed where applicable, and follows project conventions.',true,1,1,true,2) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-03','rubric-contribution-v1','ac-03','Component / API design','Interfaces are composable and match the specified props/API contract.',true,1,1,true,3) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-04','rubric-contribution-v1','ac-04','Responsive behaviour','Layout and behaviour work across mobile, tablet and desktop widths.',true,1,1,true,4) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-05','rubric-contribution-v1','ac-05','Accessibility','Semantics, labels, focus and keyboard behaviour meet WCAG 2.1 AA intent.',true,1,1,true,5) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-06','rubric-contribution-v1','ac-06','State & edge cases','Empty, loading, error and boundary states are handled deliberately.',true,1,1,true,6) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-07','rubric-contribution-v1','ac-07','No regressions','Existing behaviour is preserved; no unrelated changes in the revision.',true,1,1,true,7) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-08','rubric-contribution-v1','ac-08','Performance','No obvious performance regressions (renders, queries, bundle).',true,1,1,true,8) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-09','rubric-contribution-v1','ac-09','Tests & artifacts','Tests/artifacts demonstrate the change and pass as submitted.',true,1,1,true,9) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-10','rubric-contribution-v1','ac-10','Documentation','README/JSDoc/notes explain usage and decisions where relevant.',true,1,1,true,10) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-11','rubric-contribution-v1','ac-11','Polish beyond brief','Optional: extra polish that goes beyond the task brief.',false,1,1,false,11) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-contribution-v1-ac-12','rubric-contribution-v1','ac-12','Reusable abstraction','Optional: the work creates a reusable abstraction for future tasks.',false,1,1,false,12) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubric" ("id","domain","title","description","createdAt","updatedAt") VALUES ('rubric-project','project','Project Workspace Rubric','Acceptance criteria for project-workspace submissions (P16). All required criteria must pass; 100% task progress alone is never evidence.',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricVersion" ("id","rubricId","version","status","passThreshold","publishedAt","createdAt") VALUES ('rubric-project-v1','rubric-project',1,'published',100,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-01','rubric-project-v1','pc-01','Functional requirements','The project''s functional requirements are demonstrably met.',true,1,1,true,1) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-02','rubric-project-v1','pc-02','Architecture & structure','Codebase structure and architecture decisions are coherent and documented.',true,1,1,true,2) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-03','rubric-project-v1','pc-03','Data & API design','Data model and API boundaries are sound, validated and authorized server-side.',true,1,1,true,3) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-04','rubric-project-v1','pc-04','User experience','Core flows are usable, responsive and accessible.',true,1,1,true,4) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-05','rubric-project-v1','pc-05','Error & edge handling','Failure, empty and boundary states are handled deliberately.',true,1,1,true,5) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-06','rubric-project-v1','pc-06','Security basics','Auth, input validation and secret handling follow safe defaults.',true,1,1,true,6) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-07','rubric-project-v1','pc-07','Testing evidence','Test cases/artifacts in the workspace demonstrate verified behaviour.',true,1,1,true,7) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-08','rubric-project-v1','pc-08','Repository quality','Repository is organized, runnable from its README, and free of secrets.',true,1,1,true,8) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-09','rubric-project-v1','pc-09','Deployment / demo','A deployment or documented local run path demonstrates the project.',true,1,1,true,9) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-10','rubric-project-v1','pc-10','Summary & reflection','Submission summary honestly describes scope, limits and decisions.',true,1,1,true,10) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-11','rubric-project-v1','pc-11','Stretch features','Optional: features beyond the required milestones.',false,1,1,false,11) ON CONFLICT ("id") DO NOTHING;
INSERT INTO "ReviewRubricCriterion" ("id","rubricVersionId","key","title","description","required","weight","maxScore","feedbackRequired","position") VALUES ('rubric-project-v1-pc-12','rubric-project-v1','pc-12','Presentation polish','Optional: demo/presentation polish beyond requirements.',false,1,1,false,12) ON CONFLICT ("id") DO NOTHING;

-- Backfill review cycles for pre-B03 submissions that already have a
-- revision, so the queue/history cover existing work. Decided submissions
-- map to DECIDED with their outcome; in-flight ones wait PENDING (no
-- reviewer is invented — Submission.reviewerId is only set on decisions
-- pre-B03, and those cycles are already decided).
INSERT INTO "ReviewRequest" ("id","submissionId","revisionId","revisionN","domain","contributorId","rubricVersionId","status","outcome","dueAt","decidedAt","version","createdAt","updatedAt")
SELECT gen_random_uuid()::text, s."id", r."id", r."n",
  CASE WHEN s."projectEnrollmentId" IS NOT NULL THEN 'project' ELSE 'contribution' END,
  s."contributorId",
  CASE WHEN s."projectEnrollmentId" IS NOT NULL THEN 'rubric-project-v1' ELSE 'rubric-contribution-v1' END,
  CASE WHEN s."status" IN ('accepted','changes-requested','rejected') THEN 'DECIDED' ELSE 'PENDING' END,
  CASE s."status" WHEN 'accepted' THEN 'ACCEPTED' WHEN 'changes-requested' THEN 'CHANGES_REQUESTED' WHEN 'rejected' THEN 'REJECTED' ELSE NULL END,
  r."createdAt" + INTERVAL '48 hours',
  CASE WHEN s."status" IN ('accepted','changes-requested','rejected') THEN s."updatedAt" ELSE NULL END,
  1, r."createdAt", s."updatedAt"
FROM "Submission" s
JOIN LATERAL (SELECT * FROM "SubmissionRevision" WHERE "submissionId" = s."id" ORDER BY "n" DESC LIMIT 1) r ON true
WHERE s."status" IN ('submitted','under-review','accepted','changes-requested','rejected')
ON CONFLICT ("revisionId") DO NOTHING;

-- Link pre-B03 evidence to its backfilled cycle (exactly-once refs).
UPDATE "SkillEvidence" e
SET "reviewRequestId" = rr."id",
    "criteriaTotal" = COALESCE(e."criteriaTotal", 10),
    "totalScore" = COALESCE(e."totalScore", e."criteriaPassed" * 10)
FROM "ReviewRequest" rr
WHERE rr."submissionId" = e."submissionId"
  AND rr."outcome" = 'ACCEPTED'
  AND e."reviewRequestId" IS NULL;

-- Link pre-B03 published feedback to the latest cycle of its submission.
UPDATE "ReviewFeedback" f
SET "reviewRequestId" = rr."id", "revisionN" = rr."revisionN"
FROM "ReviewRequest" rr
WHERE rr."submissionId" = f."submissionId"
  AND f."reviewRequestId" IS NULL;
