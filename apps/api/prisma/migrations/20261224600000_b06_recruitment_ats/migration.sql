-- B06 Recruitment/Hiring/ATS: additive only (19 new tables, widened
-- member role/status + interview status checks, new columns on Job/
-- JobApplication/ApplicationInterview/JobScreeningQuestion).
-- Migration-owned FTS/trigram indexes from B01-B05 are preserved
-- (prisma diff drops for them were stripped).

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- AlterTable
ALTER TABLE "ApplicationInterview" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "instructions" TEXT,
ADD COLUMN     "jobId" TEXT,
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'technical',
ADD COLUMN     "organizationId" TEXT,
ADD COLUMN     "title" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "department" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "JobApplication" ADD COLUMN     "assignedToId" TEXT,
ADD COLUMN     "currentStageId" TEXT,
ADD COLUMN     "rejectionReasonCode" TEXT,
ADD COLUMN     "stageEnteredAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "JobScreeningQuestion" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable

-- AlterTable

-- AlterTable

-- AlterTable

-- AlterTable

-- AlterTable

-- CreateTable
CREATE TABLE "OrganizationInvitation" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "normalizedEmail" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'recruiter',
    "tokenHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "invitedById" TEXT,
    "acceptedById" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HiringTeamMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "teamRole" TEXT NOT NULL DEFAULT 'interviewer',
    "canViewDocuments" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HiringTeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentPipeline" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "jobId" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Default pipeline',
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentPipeline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PipelineStage" (
    "id" TEXT NOT NULL,
    "pipelineId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'active',
    "candidateStatus" TEXT NOT NULL,
    "candidateLabel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PipelineStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationStageHistory" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "fromStageId" TEXT,
    "toStageId" TEXT,
    "fromStageKey" TEXT,
    "toStageKey" TEXT NOT NULL,
    "actorId" TEXT,
    "candidateNote" TEXT,
    "internalNote" TEXT,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationStageHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateNote" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'team',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateTag" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT 'slate',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationTag" (
    "applicationId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationTag_pkey" PRIMARY KEY ("applicationId","tagId")
);

-- CreateTable
CREATE TABLE "EvaluationCriterion" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "jobId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "weight" INTEGER NOT NULL DEFAULT 1,
    "maxScore" INTEGER NOT NULL DEFAULT 5,
    "position" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EvaluationCriterion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateEvaluation" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "evaluatorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "recommendation" TEXT,
    "summary" TEXT NOT NULL DEFAULT '',
    "strengths" TEXT NOT NULL DEFAULT '',
    "concerns" TEXT NOT NULL DEFAULT '',
    "clarification" TEXT NOT NULL DEFAULT '',
    "evidenceRefs" JSONB,
    "overallScore" DOUBLE PRECISION,
    "version" INTEGER NOT NULL DEFAULT 1,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationCriterionResult" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "criterionId" TEXT,
    "criterionName" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL DEFAULT 5,
    "comment" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvaluationCriterionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewParticipant" (
    "id" TEXT NOT NULL,
    "interviewId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'interviewer',
    "status" TEXT NOT NULL DEFAULT 'invited',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterviewParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewFeedback" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "interviewId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "rating" INTEGER,
    "recommendation" TEXT,
    "strengths" TEXT NOT NULL DEFAULT '',
    "concerns" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewHistory" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "interviewId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT,
    "detail" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterviewHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobOffer" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "currentRevision" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "declinedAt" TIMESTAMP(3),
    "declineReason" TEXT,
    "withdrawnAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfferRevision" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL DEFAULT 'full-time',
    "location" TEXT NOT NULL DEFAULT '',
    "compensationAmount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "compensationPeriod" TEXT NOT NULL DEFAULT 'year',
    "startDate" TIMESTAMP(3),
    "terms" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'current',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OfferRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationInformationRequest" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "requestedById" TEXT,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "response" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationInformationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobRevision" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "changeSummary" TEXT NOT NULL DEFAULT '',
    "snapshot" JSONB NOT NULL,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentAuditLog" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationInvitation_tokenHash_key" ON "OrganizationInvitation"("tokenHash");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_organizationId_status_idx" ON "OrganizationInvitation"("organizationId", "status");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_normalizedEmail_status_idx" ON "OrganizationInvitation"("normalizedEmail", "status");

-- CreateIndex
CREATE INDEX "HiringTeamMember_organizationId_userId_status_idx" ON "HiringTeamMember"("organizationId", "userId", "status");

-- CreateIndex
CREATE INDEX "HiringTeamMember_jobId_status_idx" ON "HiringTeamMember"("jobId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HiringTeamMember_jobId_userId_key" ON "HiringTeamMember"("jobId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentPipeline_jobId_key" ON "RecruitmentPipeline"("jobId");

-- CreateIndex
CREATE INDEX "RecruitmentPipeline_organizationId_isTemplate_idx" ON "RecruitmentPipeline"("organizationId", "isTemplate");

-- CreateIndex
CREATE INDEX "PipelineStage_organizationId_pipelineId_position_idx" ON "PipelineStage"("organizationId", "pipelineId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PipelineStage_pipelineId_key_key" ON "PipelineStage"("pipelineId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "PipelineStage_pipelineId_position_key" ON "PipelineStage"("pipelineId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationStageHistory_dedupeKey_key" ON "ApplicationStageHistory"("dedupeKey");

-- CreateIndex
CREATE INDEX "ApplicationStageHistory_applicationId_createdAt_idx" ON "ApplicationStageHistory"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "ApplicationStageHistory_organizationId_createdAt_idx" ON "ApplicationStageHistory"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "CandidateNote_applicationId_createdAt_idx" ON "CandidateNote"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "CandidateNote_organizationId_authorId_idx" ON "CandidateNote"("organizationId", "authorId");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateTag_organizationId_normalizedName_key" ON "CandidateTag"("organizationId", "normalizedName");

-- CreateIndex
CREATE INDEX "ApplicationTag_organizationId_tagId_idx" ON "ApplicationTag"("organizationId", "tagId");

-- CreateIndex
CREATE INDEX "EvaluationCriterion_jobId_active_position_idx" ON "EvaluationCriterion"("jobId", "active", "position");

-- CreateIndex
CREATE INDEX "EvaluationCriterion_organizationId_active_idx" ON "EvaluationCriterion"("organizationId", "active");

-- CreateIndex
CREATE INDEX "CandidateEvaluation_applicationId_status_idx" ON "CandidateEvaluation"("applicationId", "status");

-- CreateIndex
CREATE INDEX "CandidateEvaluation_organizationId_evaluatorId_status_idx" ON "CandidateEvaluation"("organizationId", "evaluatorId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "EvaluationCriterionResult_evaluationId_criterionName_key" ON "EvaluationCriterionResult"("evaluationId", "criterionName");

-- CreateIndex
CREATE INDEX "InterviewParticipant_userId_status_idx" ON "InterviewParticipant"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InterviewParticipant_interviewId_userId_key" ON "InterviewParticipant"("interviewId", "userId");

-- CreateIndex
CREATE INDEX "InterviewFeedback_applicationId_status_idx" ON "InterviewFeedback"("applicationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InterviewFeedback_interviewId_authorId_key" ON "InterviewFeedback"("interviewId", "authorId");

-- CreateIndex
CREATE INDEX "InterviewHistory_interviewId_createdAt_idx" ON "InterviewHistory"("interviewId", "createdAt");

-- CreateIndex
CREATE INDEX "JobOffer_organizationId_status_idx" ON "JobOffer"("organizationId", "status");

-- CreateIndex
CREATE INDEX "JobOffer_applicationId_status_idx" ON "JobOffer"("applicationId", "status");

-- CreateIndex
CREATE INDEX "JobOffer_jobId_status_idx" ON "JobOffer"("jobId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "OfferRevision_offerId_revisionNumber_key" ON "OfferRevision"("offerId", "revisionNumber");

-- CreateIndex
CREATE INDEX "ApplicationInformationRequest_applicationId_status_idx" ON "ApplicationInformationRequest"("applicationId", "status");

-- CreateIndex
CREATE INDEX "ApplicationInformationRequest_organizationId_status_idx" ON "ApplicationInformationRequest"("organizationId", "status");

-- CreateIndex
CREATE INDEX "JobRevision_organizationId_createdAt_idx" ON "JobRevision"("organizationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "JobRevision_jobId_version_key" ON "JobRevision"("jobId", "version");

-- CreateIndex
CREATE INDEX "RecruitmentAuditLog_organizationId_createdAt_idx" ON "RecruitmentAuditLog"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "RecruitmentAuditLog_organizationId_entityType_entityId_idx" ON "RecruitmentAuditLog"("organizationId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "ApplicationInterview_organizationId_scheduledAt_idx" ON "ApplicationInterview"("organizationId", "scheduledAt");

-- CreateIndex
CREATE INDEX "JobApplication_jobId_currentStageId_idx" ON "JobApplication"("jobId", "currentStageId");

-- CreateIndex
CREATE INDEX "JobApplication_assignedToId_status_idx" ON "JobApplication"("assignedToId", "status");

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_currentStageId_fkey" FOREIGN KEY ("currentStageId") REFERENCES "PipelineStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HiringTeamMember" ADD CONSTRAINT "HiringTeamMember_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HiringTeamMember" ADD CONSTRAINT "HiringTeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentPipeline" ADD CONSTRAINT "RecruitmentPipeline_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentPipeline" ADD CONSTRAINT "RecruitmentPipeline_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PipelineStage" ADD CONSTRAINT "PipelineStage_pipelineId_fkey" FOREIGN KEY ("pipelineId") REFERENCES "RecruitmentPipeline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationStageHistory" ADD CONSTRAINT "ApplicationStageHistory_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationStageHistory" ADD CONSTRAINT "ApplicationStageHistory_fromStageId_fkey" FOREIGN KEY ("fromStageId") REFERENCES "PipelineStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationStageHistory" ADD CONSTRAINT "ApplicationStageHistory_toStageId_fkey" FOREIGN KEY ("toStageId") REFERENCES "PipelineStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateNote" ADD CONSTRAINT "CandidateNote_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateNote" ADD CONSTRAINT "CandidateNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateTag" ADD CONSTRAINT "CandidateTag_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationTag" ADD CONSTRAINT "ApplicationTag_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationTag" ADD CONSTRAINT "ApplicationTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "CandidateTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationCriterion" ADD CONSTRAINT "EvaluationCriterion_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateEvaluation" ADD CONSTRAINT "CandidateEvaluation_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateEvaluation" ADD CONSTRAINT "CandidateEvaluation_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationCriterionResult" ADD CONSTRAINT "EvaluationCriterionResult_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "CandidateEvaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationCriterionResult" ADD CONSTRAINT "EvaluationCriterionResult_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "EvaluationCriterion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewParticipant" ADD CONSTRAINT "InterviewParticipant_interviewId_fkey" FOREIGN KEY ("interviewId") REFERENCES "ApplicationInterview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewParticipant" ADD CONSTRAINT "InterviewParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewFeedback" ADD CONSTRAINT "InterviewFeedback_interviewId_fkey" FOREIGN KEY ("interviewId") REFERENCES "ApplicationInterview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewFeedback" ADD CONSTRAINT "InterviewFeedback_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewHistory" ADD CONSTRAINT "InterviewHistory_interviewId_fkey" FOREIGN KEY ("interviewId") REFERENCES "ApplicationInterview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOffer" ADD CONSTRAINT "JobOffer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOffer" ADD CONSTRAINT "JobOffer_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOffer" ADD CONSTRAINT "JobOffer_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOffer" ADD CONSTRAINT "JobOffer_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferRevision" ADD CONSTRAINT "OfferRevision_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "JobOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationInformationRequest" ADD CONSTRAINT "ApplicationInformationRequest_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobRevision" ADD CONSTRAINT "JobRevision_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentAuditLog" ADD CONSTRAINT "RecruitmentAuditLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentAuditLog" ADD CONSTRAINT "RecruitmentAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- B06 checks (migration-owned; Prisma cannot express).
ALTER TABLE "OrganizationMember" DROP CONSTRAINT IF EXISTS "OrganizationMember_role_check";
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_role_check" CHECK ("role" IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer'));
ALTER TABLE "OrganizationMember" DROP CONSTRAINT IF EXISTS "OrganizationMember_status_check";
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_status_check" CHECK ("status" IN ('active','invited','suspended','removed'));
ALTER TABLE "ApplicationInterview" DROP CONSTRAINT IF EXISTS "ApplicationInterview_status_check";
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_status_check" CHECK ("status" IN ('scheduled','completed','cancelled','reschedule_requested','no_show'));
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_kind_check" CHECK ("kind" IN ('screening','technical','hr','panel','assessment_review','final'));
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_type_check" CHECK ("type" IN ('video','phone','on-site'));
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_role_check" CHECK ("role" IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer'));
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_status_check" CHECK ("status" IN ('pending','accepted','revoked','expired','declined'));
ALTER TABLE "HiringTeamMember" ADD CONSTRAINT "HiringTeamMember_role_check" CHECK ("teamRole" IN ('lead','recruiter','hiring_manager','interviewer','viewer'));
ALTER TABLE "HiringTeamMember" ADD CONSTRAINT "HiringTeamMember_status_check" CHECK ("status" IN ('active','removed'));
ALTER TABLE "PipelineStage" ADD CONSTRAINT "PipelineStage_kind_check" CHECK ("kind" IN ('active','terminal'));
ALTER TABLE "PipelineStage" ADD CONSTRAINT "PipelineStage_candidate_status_check" CHECK ("candidateStatus" IN ('SUBMITTED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','COMPLETED','OFFERED','HIRED','REJECTED','WITHDRAWN'));
ALTER TABLE "CandidateNote" ADD CONSTRAINT "CandidateNote_visibility_check" CHECK ("visibility" IN ('team','private'));
ALTER TABLE "EvaluationCriterion" ADD CONSTRAINT "EvaluationCriterion_weight_check" CHECK ("weight" BETWEEN 1 AND 10 AND "maxScore" BETWEEN 1 AND 10);
ALTER TABLE "CandidateEvaluation" ADD CONSTRAINT "CandidateEvaluation_status_check" CHECK ("status" IN ('draft','submitted'));
ALTER TABLE "CandidateEvaluation" ADD CONSTRAINT "CandidateEvaluation_recommendation_check" CHECK ("recommendation" IS NULL OR "recommendation" IN ('strong_yes','yes','mixed','no','strong_no'));
ALTER TABLE "EvaluationCriterionResult" ADD CONSTRAINT "EvaluationCriterionResult_score_check" CHECK ("score" >= 0 AND "score" <= "maxScore");
ALTER TABLE "InterviewParticipant" ADD CONSTRAINT "InterviewParticipant_role_check" CHECK ("role" IN ('interviewer','observer'));
ALTER TABLE "InterviewParticipant" ADD CONSTRAINT "InterviewParticipant_status_check" CHECK ("status" IN ('invited','accepted','declined'));
ALTER TABLE "InterviewFeedback" ADD CONSTRAINT "InterviewFeedback_status_check" CHECK ("status" IN ('draft','submitted'));
ALTER TABLE "InterviewFeedback" ADD CONSTRAINT "InterviewFeedback_rating_check" CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 5);
ALTER TABLE "InterviewFeedback" ADD CONSTRAINT "InterviewFeedback_recommendation_check" CHECK ("recommendation" IS NULL OR "recommendation" IN ('strong_yes','yes','mixed','no','strong_no'));
ALTER TABLE "JobOffer" ADD CONSTRAINT "JobOffer_status_check" CHECK ("status" IN ('draft','pending_approval','approved','sent','accepted','declined','withdrawn','expired'));
ALTER TABLE "OfferRevision" ADD CONSTRAINT "OfferRevision_compensation_check" CHECK ("compensationAmount" >= 0);
ALTER TABLE "OfferRevision" ADD CONSTRAINT "OfferRevision_status_check" CHECK ("status" IN ('current','superseded','sent'));
ALTER TABLE "ApplicationInformationRequest" ADD CONSTRAINT "ApplicationInformationRequest_status_check" CHECK ("status" IN ('pending','responded','closed'));

-- Race backstops (partial uniques Prisma cannot express).
CREATE UNIQUE INDEX "OrganizationInvitation_pending_unique" ON "OrganizationInvitation"("organizationId", "normalizedEmail") WHERE "status" = 'pending';
CREATE UNIQUE INDEX "JobOffer_active_unique" ON "JobOffer"("applicationId") WHERE "status" IN ('draft','pending_approval','approved','sent');
CREATE UNIQUE INDEX "CandidateEvaluation_draft_unique" ON "CandidateEvaluation"("applicationId", "evaluatorId") WHERE "status" = 'draft';

-- Candidate search support (name/email substring within one tenant job).
CREATE INDEX IF NOT EXISTS "JobApplication_fullName_trgm_idx" ON "JobApplication" USING gin ("fullName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "JobApplication_email_trgm_idx" ON "JobApplication" USING gin ("email" gin_trgm_ops);

-- Backfill interview tenant columns from the shared B05 records.
UPDATE "ApplicationInterview" i SET "organizationId" = j."organizationId", "jobId" = a."jobId"
FROM "JobApplication" a JOIN "Job" j ON j."id" = a."jobId"
WHERE a."id" = i."applicationId" AND i."organizationId" IS NULL;

-- Append-only audit: updates/deletes are rejected at the database layer.
CREATE OR REPLACE FUNCTION aptiverse_audit_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'RecruitmentAuditLog is append-only';
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS "RecruitmentAuditLog_append_only" ON "RecruitmentAuditLog";
CREATE TRIGGER "RecruitmentAuditLog_append_only"
  BEFORE UPDATE OR DELETE ON "RecruitmentAuditLog"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_audit_append_only();
