-- B05 Jobs & Application Management (additive, non-destructive).
-- 15 new tables; no existing table altered. Unmanaged FTS/trigram indexes
-- from B01/B02/B04 are preserved (diff drops filtered).

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "sizeLabel" TEXT NOT NULL DEFAULT '',
    "headquarters" TEXT NOT NULL DEFAULT '',
    "websiteUrl" TEXT,
    "logoMediaId" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'unverified',
    "verifiedAt" TIMESTAMP(3),
    "verificationNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'recruiter',
    "status" TEXT NOT NULL DEFAULT 'active',
    "invitedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Engineering',
    "description" TEXT NOT NULL DEFAULT '',
    "responsibilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "employmentType" TEXT NOT NULL DEFAULT 'full-time',
    "workplaceType" TEXT NOT NULL DEFAULT 'hybrid',
    "location" TEXT NOT NULL DEFAULT '',
    "experienceMinYears" INTEGER NOT NULL DEFAULT 0,
    "experienceMaxYears" INTEGER,
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "salaryPeriod" TEXT NOT NULL DEFAULT 'year',
    "salaryVisible" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "applicationMethod" TEXT NOT NULL DEFAULT 'native',
    "externalUrl" TEXT,
    "positions" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobSkill" (
    "jobId" TEXT NOT NULL,
    "skillId" TEXT,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'required',
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "JobSkill_pkey" PRIMARY KEY ("jobId","normalizedName","kind")
);

-- CreateTable
CREATE TABLE "JobScreeningQuestion" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "options" JSONB,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "maxLength" INTEGER,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobScreeningQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobStatusHistory" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedJob" (
    "userId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedJob_pkey" PRIMARY KEY ("userId","jobId")
);

-- CreateTable
CREATE TABLE "JobAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "query" TEXT NOT NULL DEFAULT '',
    "filters" JSONB,
    "frequency" TEXT NOT NULL DEFAULT 'weekly',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobApplication" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "jobId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'native',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "fullName" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL DEFAULT '',
    "coverLetter" TEXT NOT NULL DEFAULT '',
    "links" JSONB,
    "includePortfolio" BOOLEAN NOT NULL DEFAULT false,
    "consentShare" BOOLEAN NOT NULL DEFAULT false,
    "externalCompany" TEXT,
    "externalTitle" TEXT,
    "externalUrl" TEXT,
    "externalAppliedAt" TIMESTAMP(3),
    "idempotencyKey" TEXT,
    "submittedAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationSnapshot" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationDocument" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "applicationId" TEXT,
    "mediaAssetId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "fileName" TEXT NOT NULL DEFAULT '',
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksum" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationEvidenceSelection" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "evidenceId" TEXT,
    "projectEnrollmentId" TEXT,
    "snapshotData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationEvidenceSelection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationAnswer" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "questionId" TEXT,
    "promptSnapshot" TEXT NOT NULL,
    "typeSnapshot" TEXT NOT NULL,
    "value" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationStatusHistory" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "actorId" TEXT,
    "actorKind" TEXT NOT NULL DEFAULT 'candidate',
    "candidateNote" TEXT,
    "internalNote" TEXT,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationInterview" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "type" TEXT NOT NULL DEFAULT 'video',
    "location" TEXT,
    "meetingUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "rescheduleRequestedAt" TIMESTAMP(3),
    "rescheduleReason" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationInterview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "Organization_verificationStatus_idx" ON "Organization"("verificationStatus");

-- CreateIndex
CREATE INDEX "Organization_status_idx" ON "Organization"("status");

-- CreateIndex
CREATE INDEX "OrganizationMember_userId_status_idx" ON "OrganizationMember"("userId", "status");

-- CreateIndex
CREATE INDEX "OrganizationMember_organizationId_status_role_idx" ON "OrganizationMember"("organizationId", "status", "role");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Job_slug_key" ON "Job"("slug");

-- CreateIndex
CREATE INDEX "Job_status_publishedAt_idx" ON "Job"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Job_organizationId_status_idx" ON "Job"("organizationId", "status");

-- CreateIndex
CREATE INDEX "Job_category_status_idx" ON "Job"("category", "status");

-- CreateIndex
CREATE INDEX "Job_employmentType_workplaceType_status_idx" ON "Job"("employmentType", "workplaceType", "status");

-- CreateIndex
CREATE INDEX "Job_deadlineAt_idx" ON "Job"("deadlineAt");

-- CreateIndex
CREATE INDEX "JobSkill_normalizedName_kind_idx" ON "JobSkill"("normalizedName", "kind");

-- CreateIndex
CREATE INDEX "JobSkill_jobId_kind_position_idx" ON "JobSkill"("jobId", "kind", "position");

-- CreateIndex
CREATE INDEX "JobScreeningQuestion_jobId_position_idx" ON "JobScreeningQuestion"("jobId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "JobScreeningQuestion_jobId_position_key" ON "JobScreeningQuestion"("jobId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "JobStatusHistory_dedupeKey_key" ON "JobStatusHistory"("dedupeKey");

-- CreateIndex
CREATE INDEX "JobStatusHistory_jobId_createdAt_idx" ON "JobStatusHistory"("jobId", "createdAt");

-- CreateIndex
CREATE INDEX "SavedJob_userId_createdAt_idx" ON "SavedJob"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "JobAlert_userId_active_idx" ON "JobAlert"("userId", "active");

-- CreateIndex
CREATE INDEX "JobApplication_candidateId_status_updatedAt_idx" ON "JobApplication"("candidateId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "JobApplication_jobId_status_idx" ON "JobApplication"("jobId", "status");

-- CreateIndex
CREATE INDEX "JobApplication_candidateId_submittedAt_idx" ON "JobApplication"("candidateId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "JobApplication_candidateId_idempotencyKey_key" ON "JobApplication"("candidateId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationSnapshot_applicationId_key" ON "ApplicationSnapshot"("applicationId");

-- CreateIndex
CREATE INDEX "ApplicationDocument_ownerId_kind_idx" ON "ApplicationDocument"("ownerId", "kind");

-- CreateIndex
CREATE INDEX "ApplicationDocument_applicationId_idx" ON "ApplicationDocument"("applicationId");

-- CreateIndex
CREATE INDEX "ApplicationEvidenceSelection_applicationId_idx" ON "ApplicationEvidenceSelection"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationEvidenceSelection_applicationId_evidenceId_key" ON "ApplicationEvidenceSelection"("applicationId", "evidenceId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationEvidenceSelection_applicationId_projectEnrollmen_key" ON "ApplicationEvidenceSelection"("applicationId", "projectEnrollmentId");

-- CreateIndex
CREATE INDEX "ApplicationAnswer_applicationId_idx" ON "ApplicationAnswer"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationAnswer_applicationId_questionId_key" ON "ApplicationAnswer"("applicationId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationStatusHistory_dedupeKey_key" ON "ApplicationStatusHistory"("dedupeKey");

-- CreateIndex
CREATE INDEX "ApplicationStatusHistory_applicationId_createdAt_idx" ON "ApplicationStatusHistory"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "ApplicationInterview_applicationId_scheduledAt_idx" ON "ApplicationInterview"("applicationId", "scheduledAt");

-- CreateIndex
CREATE INDEX "ApplicationInterview_status_scheduledAt_idx" ON "ApplicationInterview"("status", "scheduledAt");

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSkill" ADD CONSTRAINT "JobSkill_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSkill" ADD CONSTRAINT "JobSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobScreeningQuestion" ADD CONSTRAINT "JobScreeningQuestion_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobStatusHistory" ADD CONSTRAINT "JobStatusHistory_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobStatusHistory" ADD CONSTRAINT "JobStatusHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedJob" ADD CONSTRAINT "SavedJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedJob" ADD CONSTRAINT "SavedJob_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobAlert" ADD CONSTRAINT "JobAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationSnapshot" ADD CONSTRAINT "ApplicationSnapshot_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationEvidenceSelection" ADD CONSTRAINT "ApplicationEvidenceSelection_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationEvidenceSelection" ADD CONSTRAINT "ApplicationEvidenceSelection_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "SkillEvidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationEvidenceSelection" ADD CONSTRAINT "ApplicationEvidenceSelection_projectEnrollmentId_fkey" FOREIGN KEY ("projectEnrollmentId") REFERENCES "ProjectEnrollment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationAnswer" ADD CONSTRAINT "ApplicationAnswer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationAnswer" ADD CONSTRAINT "ApplicationAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "JobScreeningQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationStatusHistory" ADD CONSTRAINT "ApplicationStatusHistory_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationStatusHistory" ADD CONSTRAINT "ApplicationStatusHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- B05 checks, partial uniques, FTS (migration-owned, Prisma cannot express).
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_verification_check" CHECK ("verificationStatus" IN ('unverified','pending','verified','rejected'));
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_status_check" CHECK ("status" IN ('active','suspended'));
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_role_check" CHECK ("role" IN ('owner','admin','recruiter','viewer'));
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_status_check" CHECK ("status" IN ('active','invited','removed'));
ALTER TABLE "Job" ADD CONSTRAINT "Job_status_check" CHECK ("status" IN ('DRAFT','PUBLISHED','PAUSED','CLOSED','ARCHIVED'));
ALTER TABLE "Job" ADD CONSTRAINT "Job_employment_check" CHECK ("employmentType" IN ('full-time','part-time','internship','contract','freelance'));
ALTER TABLE "Job" ADD CONSTRAINT "Job_workplace_check" CHECK ("workplaceType" IN ('remote','hybrid','on-site'));
ALTER TABLE "Job" ADD CONSTRAINT "Job_method_check" CHECK ("applicationMethod" IN ('native','external'));
ALTER TABLE "Job" ADD CONSTRAINT "Job_salary_check" CHECK (("salaryMin" IS NULL OR "salaryMin" >= 0) AND ("salaryMax" IS NULL OR "salaryMax" >= 0) AND ("salaryMin" IS NULL OR "salaryMax" IS NULL OR "salaryMin" <= "salaryMax"));
ALTER TABLE "Job" ADD CONSTRAINT "Job_experience_check" CHECK ("experienceMinYears" >= 0 AND ("experienceMaxYears" IS NULL OR "experienceMaxYears" >= "experienceMinYears"));
ALTER TABLE "Job" ADD CONSTRAINT "Job_deadline_check" CHECK ("deadlineAt" IS NULL OR "publishedAt" IS NULL OR "deadlineAt" > "publishedAt");
ALTER TABLE "Job" ADD CONSTRAINT "Job_positions_check" CHECK ("positions" >= 1);
ALTER TABLE "JobSkill" ADD CONSTRAINT "JobSkill_kind_check" CHECK ("kind" IN ('required','preferred'));
ALTER TABLE "JobScreeningQuestion" ADD CONSTRAINT "JobScreeningQuestion_type_check" CHECK ("type" IN ('short_text','long_text','yes_no','single_choice','multi_choice','numeric','url'));
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_status_check" CHECK ("status" IN ('DRAFT','SUBMITTED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','COMPLETED','OFFERED','HIRED','REJECTED','WITHDRAWN'));
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_source_check" CHECK ("source" IN ('native','external'));
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_subject_check" CHECK (("source" = 'native' AND "jobId" IS NOT NULL) OR ("source" = 'external' AND "externalCompany" IS NOT NULL AND "externalTitle" IS NOT NULL));
ALTER TABLE "ApplicationDocument" ADD CONSTRAINT "ApplicationDocument_kind_check" CHECK ("kind" IN ('resume','cover_letter','supporting'));
ALTER TABLE "ApplicationEvidenceSelection" ADD CONSTRAINT "ApplicationEvidenceSelection_kind_check" CHECK ("kind" IN ('evidence','project'));
ALTER TABLE "ApplicationEvidenceSelection" ADD CONSTRAINT "ApplicationEvidenceSelection_subject_check" CHECK (("kind" = 'evidence' AND "evidenceId" IS NOT NULL AND "projectEnrollmentId" IS NULL) OR ("kind" = 'project' AND "projectEnrollmentId" IS NOT NULL AND "evidenceId" IS NULL));
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_status_check" CHECK ("status" IN ('scheduled','completed','cancelled','reschedule_requested'));
ALTER TABLE "ApplicationInterview" ADD CONSTRAINT "ApplicationInterview_duration_check" CHECK ("durationMinutes" BETWEEN 5 AND 480);
-- Duplicate native application prevention (withdrawn may re-apply).
CREATE UNIQUE INDEX "JobApplication_candidate_job_active_key" ON "JobApplication" ("candidateId", "jobId") WHERE "source" = 'native' AND "status" <> 'WITHDRAWN';
CREATE INDEX "Job_public_catalogue_idx" ON "Job" ("status", "publishedAt" DESC) WHERE "status" = 'PUBLISHED';
ALTER TABLE "Job" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("category", '') || ' ' || coalesce("location", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("description", '')), 'C')
  ) STORED;
CREATE INDEX "Job_searchVector_idx" ON "Job" USING GIN ("searchVector");
CREATE INDEX "Job_title_trgm_idx" ON "Job" USING GIN ("title" gin_trgm_ops);
-- B05 application documents reuse MediaAsset storage; widen kind check.
ALTER TABLE "MediaAsset" DROP CONSTRAINT IF EXISTS "MediaAsset_kind_check";
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_kind_check" CHECK ("kind" IN ('avatar','cover','resume','application-resume','application-cover_letter','application-supporting'));
