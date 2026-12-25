-- B15 Career Preparation / Resume Builder (P39): additive, non-destructive.
-- 20 new tables (career profile/roles/goals/plans/readiness/tasks,
-- resumes/versions/templates/analyses, cover letters, exports,
-- milestones, behavioral notes, interview prep, document shares).
-- Canonical identity/skills/portfolio/evidence/jobs are reused.
-- Generated from `prisma migrate diff` with migration-owned FTS/trgm
-- index drops filtered out (B12/B13 pattern).

-- CreateTable
CREATE TABLE "CareerProfile" (
    "userId" TEXT NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'FRESHER',
    "experienceLevel" TEXT NOT NULL DEFAULT 'entry',
    "targetIndustry" TEXT NOT NULL DEFAULT '',
    "domains" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "employmentTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "workModes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "locations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "targetCompensation" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "weeklyHours" INTEGER NOT NULL DEFAULT 10,
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "shareWithInstitution" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CareerRole" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "experienceLevel" TEXT NOT NULL DEFAULT 'entry',
    "responsibilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tools" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "interviewCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "learningPathSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL DEFAULT 'published',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerRoleVersion" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "sourceNote" TEXT NOT NULL DEFAULT 'Curated platform guidance',
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerRoleVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerRoleSkill" (
    "id" TEXT NOT NULL,
    "roleVersionId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "requirementLevel" TEXT NOT NULL DEFAULT 'intermediate',
    "importance" TEXT NOT NULL DEFAULT 'required',
    "weight" INTEGER NOT NULL DEFAULT 1,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CareerRoleSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "roleVersionId" TEXT,
    "targetDate" TIMESTAMP(3),
    "priority" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "weeklyHours" INTEGER NOT NULL DEFAULT 10,
    "completedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerPlan" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerPlanItem" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'learning',
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "resourceRef" TEXT,
    "skillName" TEXT,
    "estimateHours" DOUBLE PRECISION,
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'todo',
    "position" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerPlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerReadinessSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "methodologyVersion" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "components" JSONB NOT NULL,
    "dataCoverage" DOUBLE PRECISION NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerReadinessSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT,
    "title" TEXT NOT NULL,
    "area" TEXT NOT NULL DEFAULT 'General',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'todo',
    "completionKind" TEXT,
    "linkedRef" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeTemplate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "columns" INTEGER NOT NULL DEFAULT 1,
    "atsFriendly" BOOLEAN NOT NULL DEFAULT true,
    "configuration" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'published',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resume" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'general',
    "targetRoleId" TEXT,
    "targetJobId" TEXT,
    "templateId" TEXT,
    "templateSlug" TEXT NOT NULL DEFAULT 'minimal-ats',
    "status" TEXT NOT NULL DEFAULT 'active',
    "content" JSONB NOT NULL DEFAULT '{}',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeVersion" (
    "id" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "contentSnapshot" JSONB NOT NULL,
    "templateSlug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeAnalysis" (
    "id" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT,
    "methodologyVersion" TEXT NOT NULL,
    "findings" JSONB NOT NULL,
    "ats" JSONB NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumeAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoverLetter" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "jobId" TEXT,
    "company" TEXT NOT NULL DEFAULT '',
    "position" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'active',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoverLetter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoverLetterVersion" (
    "id" TEXT NOT NULL,
    "coverLetterId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "contentSnapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoverLetterVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerDocumentExport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "documentKind" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "versionId" TEXT,
    "format" TEXT NOT NULL,
    "pageSize" TEXT NOT NULL DEFAULT 'A4',
    "status" TEXT NOT NULL DEFAULT 'completed',
    "fileName" TEXT NOT NULL DEFAULT '',
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "storageReference" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerDocumentExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerMilestone" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "criteria" TEXT NOT NULL DEFAULT '',
    "sourceRef" TEXT,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BehavioralNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "situation" TEXT NOT NULL DEFAULT '',
    "task" TEXT NOT NULL DEFAULT '',
    "action" TEXT NOT NULL DEFAULT '',
    "result" TEXT NOT NULL DEFAULT '',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BehavioralNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewPrepProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'todo',
    "selfAssessment" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterviewPrepProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerDocumentShare" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "granteeId" TEXT NOT NULL,
    "resumeId" TEXT,
    "coverLetterId" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'read',
    "status" TEXT NOT NULL DEFAULT 'active',
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "CareerDocumentShare_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CareerRole_slug_key" ON "CareerRole"("slug");

-- CreateIndex
CREATE INDEX "CareerRole_status_experienceLevel_idx" ON "CareerRole"("status", "experienceLevel");

-- CreateIndex
CREATE UNIQUE INDEX "CareerRoleVersion_roleId_version_key" ON "CareerRoleVersion"("roleId", "version");

-- CreateIndex
CREATE INDEX "CareerRoleSkill_skillId_idx" ON "CareerRoleSkill"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "CareerRoleSkill_roleVersionId_skillId_key" ON "CareerRoleSkill"("roleVersionId", "skillId");

-- CreateIndex
CREATE INDEX "CareerGoal_userId_status_idx" ON "CareerGoal"("userId", "status");

-- CreateIndex
CREATE INDEX "CareerGoal_userId_isPrimary_idx" ON "CareerGoal"("userId", "isPrimary");

-- CreateIndex
CREATE INDEX "CareerPlan_userId_status_idx" ON "CareerPlan"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CareerPlan_goalId_version_key" ON "CareerPlan"("goalId", "version");

-- CreateIndex
CREATE INDEX "CareerPlanItem_planId_phase_position_idx" ON "CareerPlanItem"("planId", "phase", "position");

-- CreateIndex
CREATE INDEX "CareerReadinessSnapshot_goalId_calculatedAt_idx" ON "CareerReadinessSnapshot"("goalId", "calculatedAt");

-- CreateIndex
CREATE INDEX "CareerReadinessSnapshot_userId_calculatedAt_idx" ON "CareerReadinessSnapshot"("userId", "calculatedAt");

-- CreateIndex
CREATE INDEX "CareerTask_userId_status_dueAt_idx" ON "CareerTask"("userId", "status", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResumeTemplate_slug_key" ON "ResumeTemplate"("slug");

-- CreateIndex
CREATE INDEX "Resume_userId_status_updatedAt_idx" ON "Resume"("userId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "ResumeVersion_resumeId_createdAt_idx" ON "ResumeVersion"("resumeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResumeVersion_resumeId_versionNumber_key" ON "ResumeVersion"("resumeId", "versionNumber");

-- CreateIndex
CREATE INDEX "ResumeAnalysis_resumeId_calculatedAt_idx" ON "ResumeAnalysis"("resumeId", "calculatedAt");

-- CreateIndex
CREATE INDEX "ResumeAnalysis_userId_calculatedAt_idx" ON "ResumeAnalysis"("userId", "calculatedAt");

-- CreateIndex
CREATE INDEX "CoverLetter_userId_status_updatedAt_idx" ON "CoverLetter"("userId", "status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CoverLetterVersion_coverLetterId_versionNumber_key" ON "CoverLetterVersion"("coverLetterId", "versionNumber");

-- CreateIndex
CREATE INDEX "CareerDocumentExport_userId_createdAt_idx" ON "CareerDocumentExport"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CareerDocumentExport_documentKind_documentId_idx" ON "CareerDocumentExport"("documentKind", "documentId");

-- CreateIndex
CREATE INDEX "CareerMilestone_userId_completedAt_idx" ON "CareerMilestone"("userId", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CareerMilestone_userId_code_key" ON "CareerMilestone"("userId", "code");

-- CreateIndex
CREATE INDEX "BehavioralNote_userId_updatedAt_idx" ON "BehavioralNote"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InterviewPrepProgress_userId_category_key" ON "InterviewPrepProgress"("userId", "category");

-- CreateIndex
CREATE INDEX "CareerDocumentShare_ownerId_status_idx" ON "CareerDocumentShare"("ownerId", "status");

-- CreateIndex
CREATE INDEX "CareerDocumentShare_granteeId_status_idx" ON "CareerDocumentShare"("granteeId", "status");

-- AddForeignKey
ALTER TABLE "CareerProfile" ADD CONSTRAINT "CareerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerRoleVersion" ADD CONSTRAINT "CareerRoleVersion_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "CareerRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerRoleSkill" ADD CONSTRAINT "CareerRoleSkill_roleVersionId_fkey" FOREIGN KEY ("roleVersionId") REFERENCES "CareerRoleVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerRoleSkill" ADD CONSTRAINT "CareerRoleSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerGoal" ADD CONSTRAINT "CareerGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerGoal" ADD CONSTRAINT "CareerGoal_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "CareerRole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerGoal" ADD CONSTRAINT "CareerGoal_roleVersionId_fkey" FOREIGN KEY ("roleVersionId") REFERENCES "CareerRoleVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPlan" ADD CONSTRAINT "CareerPlan_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "CareerGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPlanItem" ADD CONSTRAINT "CareerPlanItem_planId_fkey" FOREIGN KEY ("planId") REFERENCES "CareerPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerReadinessSnapshot" ADD CONSTRAINT "CareerReadinessSnapshot_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "CareerGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerTask" ADD CONSTRAINT "CareerTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_targetRoleId_fkey" FOREIGN KEY ("targetRoleId") REFERENCES "CareerRole"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ResumeTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeVersion" ADD CONSTRAINT "ResumeVersion_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeAnalysis" ADD CONSTRAINT "ResumeAnalysis_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoverLetter" ADD CONSTRAINT "CoverLetter_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoverLetterVersion" ADD CONSTRAINT "CoverLetterVersion_coverLetterId_fkey" FOREIGN KEY ("coverLetterId") REFERENCES "CoverLetter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerDocumentExport" ADD CONSTRAINT "CareerDocumentExport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerMilestone" ADD CONSTRAINT "CareerMilestone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerMilestone" ADD CONSTRAINT "CareerMilestone_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "CareerGoal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BehavioralNote" ADD CONSTRAINT "BehavioralNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewPrepProgress" ADD CONSTRAINT "InterviewPrepProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_granteeId_fkey" FOREIGN KEY ("granteeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_coverLetterId_fkey" FOREIGN KEY ("coverLetterId") REFERENCES "CoverLetter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B15 constraints: string-enum CHECKs + domain invariants.
ALTER TABLE "CareerProfile" ADD CONSTRAINT "CareerProfile_stage_check"
  CHECK ("stage" IN ('STUDENT','FRESHER','CAREER_SWITCHER','JUNIOR','MID_LEVEL','SENIOR','TECH_LEAD','ENGINEERING_MANAGER'));
ALTER TABLE "CareerProfile" ADD CONSTRAINT "CareerProfile_weekly_check"
  CHECK ("weeklyHours" BETWEEN 1 AND 80);
ALTER TABLE "CareerGoal" ADD CONSTRAINT "CareerGoal_status_check"
  CHECK ("status" IN ('DRAFT','ACTIVE','PAUSED','COMPLETED','CANCELLED','ARCHIVED'));
ALTER TABLE "CareerRoleSkill" ADD CONSTRAINT "CareerRoleSkill_importance_check"
  CHECK ("importance" IN ('required','recommended'));
ALTER TABLE "CareerPlanItem" ADD CONSTRAINT "CareerPlanItem_status_check"
  CHECK ("status" IN ('todo','in_progress','completed','skipped'));
ALTER TABLE "CareerTask" ADD CONSTRAINT "CareerTask_status_check"
  CHECK ("status" IN ('todo','in_progress','completed'));
ALTER TABLE "CareerTask" ADD CONSTRAINT "CareerTask_completion_check"
  CHECK ("completionKind" IS NULL OR "completionKind" IN ('user_marked','auto_verified'));
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_status_check"
  CHECK ("status" IN ('active','archived','deleted'));
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_revision_check" CHECK ("revision" >= 1);
ALTER TABLE "CoverLetter" ADD CONSTRAINT "CoverLetter_status_check"
  CHECK ("status" IN ('active','archived','deleted'));
ALTER TABLE "CareerDocumentExport" ADD CONSTRAINT "CareerDocumentExport_format_check"
  CHECK ("format" IN ('pdf','text','json'));
ALTER TABLE "InterviewPrepProgress" ADD CONSTRAINT "InterviewPrepProgress_status_check"
  CHECK ("status" IN ('todo','in_progress','completed'));
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_one_doc_check"
  CHECK (("resumeId" IS NULL) <> ("coverLetterId" IS NULL));
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_status_check"
  CHECK ("status" IN ('active','revoked'));
ALTER TABLE "CareerDocumentShare" ADD CONSTRAINT "CareerDocumentShare_no_self_check"
  CHECK ("ownerId" <> "granteeId");
ALTER TABLE "CareerReadinessSnapshot" ADD CONSTRAINT "CareerReadinessSnapshot_score_check"
  CHECK ("score" BETWEEN 0 AND 100 AND "dataCoverage" BETWEEN 0 AND 1);
