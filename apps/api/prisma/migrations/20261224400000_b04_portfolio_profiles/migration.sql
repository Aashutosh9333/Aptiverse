-- B04 Portfolio & Public Profile Engine (additive, non-destructive).
-- 18 new tables; no existing table is altered except by new FK targets.

-- CreateTable
CREATE TABLE "UserProfile" (
    "userId" TEXT NOT NULL,
    "handle" TEXT,
    "displayName" TEXT NOT NULL DEFAULT '',
    "headline" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "about" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL DEFAULT '',
    "availability" TEXT NOT NULL DEFAULT 'Not Looking',
    "currentFocus" TEXT NOT NULL DEFAULT '',
    "preferredStack" TEXT NOT NULL DEFAULT '',
    "focusTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "avatarMediaId" TEXT,
    "coverMediaId" TEXT,
    "contactEmail" TEXT,
    "showContactEmail" BOOLEAN NOT NULL DEFAULT false,
    "allowContact" BOOLEAN NOT NULL DEFAULT false,
    "visibility" TEXT NOT NULL DEFAULT 'private',
    "restricted" BOOLEAN NOT NULL DEFAULT false,
    "restrictionReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "HandleHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "oldHandle" TEXT NOT NULL,
    "newHandle" TEXT NOT NULL,
    "reservedUntil" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HandleHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Portfolio" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "visibility" TEXT NOT NULL DEFAULT 'private',
    "template" TEXT NOT NULL DEFAULT 'Professional',
    "accent" TEXT NOT NULL DEFAULT 'Indigo',
    "resumeMediaId" TEXT,
    "resumeVisibility" TEXT NOT NULL DEFAULT 'private',
    "version" INTEGER NOT NULL DEFAULT 1,
    "publishedVersion" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "unpublishedAt" TIMESTAMP(3),
    "publishedSnapshot" JSONB,
    "publishedDisplayName" TEXT,
    "publishedHeadline" TEXT,
    "publishedSearchText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Portfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioSection" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioSkill" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "skillId" TEXT,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "claimedLevel" TEXT NOT NULL DEFAULT 'intermediate',
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioProject" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'external',
    "projectEnrollmentId" TEXT,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "role" TEXT NOT NULL DEFAULT '',
    "tech" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "repositoryUrl" TEXT,
    "demoUrl" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioProject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioContribution" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'external',
    "submissionId" TEXT,
    "title" TEXT NOT NULL,
    "repoLabel" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "statusLabel" TEXT NOT NULL DEFAULT '',
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioContribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioEvidence" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "evidenceId" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EducationRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "degree" TEXT NOT NULL,
    "fieldOfStudy" TEXT NOT NULL DEFAULT '',
    "startYear" INTEGER,
    "endYear" INTEGER,
    "grade" TEXT NOT NULL DEFAULT '',
    "subjects" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EducationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperienceRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "location" TEXT NOT NULL DEFAULT '',
    "employmentType" TEXT NOT NULL DEFAULT '',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "current" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExperienceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CertificationRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "credentialId" TEXT NOT NULL DEFAULT '',
    "credentialUrl" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CertificationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialLink" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "normalizedUrl" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioPublication" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "snapshot" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortfolioPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioViewDaily" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "uniqueVisitors" INTEGER NOT NULL DEFAULT 0,
    "projectClicks" INTEGER NOT NULL DEFAULT 0,
    "evidenceClicks" INTEGER NOT NULL DEFAULT 0,
    "contactClicks" INTEGER NOT NULL DEFAULT 0,
    "shareClicks" INTEGER NOT NULL DEFAULT 0,
    "resumeClicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioViewDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioViewReceipt" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'view',
    "visitorHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortfolioViewReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioContactMessage" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "senderEmail" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortfolioContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioReport" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "reporterId" TEXT,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_handle_key" ON "UserProfile"("handle");

-- CreateIndex
CREATE INDEX "UserProfile_visibility_idx" ON "UserProfile"("visibility");

-- CreateIndex
CREATE UNIQUE INDEX "HandleHistory_oldHandle_key" ON "HandleHistory"("oldHandle");

-- CreateIndex
CREATE INDEX "HandleHistory_userId_createdAt_idx" ON "HandleHistory"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "HandleHistory_reservedUntil_idx" ON "HandleHistory"("reservedUntil");

-- CreateIndex
CREATE UNIQUE INDEX "Portfolio_userId_key" ON "Portfolio"("userId");

-- CreateIndex
CREATE INDEX "Portfolio_status_visibility_idx" ON "Portfolio"("status", "visibility");

-- CreateIndex
CREATE INDEX "Portfolio_publishedAt_idx" ON "Portfolio"("publishedAt");

-- CreateIndex
CREATE INDEX "PortfolioSection_portfolioId_position_idx" ON "PortfolioSection"("portfolioId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioSection_portfolioId_key_key" ON "PortfolioSection"("portfolioId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioSection_portfolioId_position_key" ON "PortfolioSection"("portfolioId", "position");

-- CreateIndex
CREATE INDEX "PortfolioSkill_portfolioId_position_idx" ON "PortfolioSkill"("portfolioId", "position");

-- CreateIndex
CREATE INDEX "PortfolioSkill_normalizedName_idx" ON "PortfolioSkill"("normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioSkill_portfolioId_normalizedName_key" ON "PortfolioSkill"("portfolioId", "normalizedName");

-- CreateIndex
CREATE INDEX "PortfolioProject_portfolioId_position_idx" ON "PortfolioProject"("portfolioId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioProject_portfolioId_projectEnrollmentId_key" ON "PortfolioProject"("portfolioId", "projectEnrollmentId");

-- CreateIndex
CREATE INDEX "PortfolioContribution_portfolioId_position_idx" ON "PortfolioContribution"("portfolioId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioContribution_portfolioId_submissionId_key" ON "PortfolioContribution"("portfolioId", "submissionId");

-- CreateIndex
CREATE INDEX "PortfolioEvidence_portfolioId_position_idx" ON "PortfolioEvidence"("portfolioId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioEvidence_portfolioId_evidenceId_key" ON "PortfolioEvidence"("portfolioId", "evidenceId");

-- CreateIndex
CREATE INDEX "EducationRecord_userId_position_idx" ON "EducationRecord"("userId", "position");

-- CreateIndex
CREATE INDEX "ExperienceRecord_userId_position_idx" ON "ExperienceRecord"("userId", "position");

-- CreateIndex
CREATE INDEX "CertificationRecord_userId_position_idx" ON "CertificationRecord"("userId", "position");

-- CreateIndex
CREATE INDEX "SocialLink_userId_position_idx" ON "SocialLink"("userId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "SocialLink_userId_platform_normalizedUrl_key" ON "SocialLink"("userId", "platform", "normalizedUrl");

-- CreateIndex
CREATE INDEX "PortfolioPublication_portfolioId_createdAt_idx" ON "PortfolioPublication"("portfolioId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioPublication_portfolioId_version_action_key" ON "PortfolioPublication"("portfolioId", "version", "action");

-- CreateIndex
CREATE INDEX "PortfolioViewDaily_day_idx" ON "PortfolioViewDaily"("day");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioViewDaily_portfolioId_day_key" ON "PortfolioViewDaily"("portfolioId", "day");

-- CreateIndex
CREATE INDEX "PortfolioViewReceipt_day_idx" ON "PortfolioViewReceipt"("day");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioViewReceipt_portfolioId_day_kind_visitorHash_key" ON "PortfolioViewReceipt"("portfolioId", "day", "kind", "visitorHash");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");

-- CreateIndex
CREATE INDEX "MediaAsset_userId_kind_idx" ON "MediaAsset"("userId", "kind");

-- CreateIndex
CREATE INDEX "PortfolioContactMessage_portfolioId_createdAt_idx" ON "PortfolioContactMessage"("portfolioId", "createdAt");

-- CreateIndex
CREATE INDEX "PortfolioReport_status_createdAt_idx" ON "PortfolioReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PortfolioReport_portfolioId_createdAt_idx" ON "PortfolioReport"("portfolioId", "createdAt");

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HandleHistory" ADD CONSTRAINT "HandleHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Portfolio" ADD CONSTRAINT "Portfolio_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSection" ADD CONSTRAINT "PortfolioSection_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSkill" ADD CONSTRAINT "PortfolioSkill_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSkill" ADD CONSTRAINT "PortfolioSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_projectEnrollmentId_fkey" FOREIGN KEY ("projectEnrollmentId") REFERENCES "ProjectEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioContribution" ADD CONSTRAINT "PortfolioContribution_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioContribution" ADD CONSTRAINT "PortfolioContribution_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioEvidence" ADD CONSTRAINT "PortfolioEvidence_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioEvidence" ADD CONSTRAINT "PortfolioEvidence_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "SkillEvidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EducationRecord" ADD CONSTRAINT "EducationRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperienceRecord" ADD CONSTRAINT "ExperienceRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CertificationRecord" ADD CONSTRAINT "CertificationRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialLink" ADD CONSTRAINT "SocialLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioPublication" ADD CONSTRAINT "PortfolioPublication_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioViewDaily" ADD CONSTRAINT "PortfolioViewDaily_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioViewReceipt" ADD CONSTRAINT "PortfolioViewReceipt_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioContactMessage" ADD CONSTRAINT "PortfolioContactMessage_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioReport" ADD CONSTRAINT "PortfolioReport_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- B04: generated FTS vector over PUBLISHED snapshot text only. Draft edits
-- never enter search; publish/unpublish maintain publishedSearchText.
ALTER TABLE "Portfolio" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("publishedDisplayName",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("publishedHeadline",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("publishedSearchText",'')), 'C')
  ) STORED;
CREATE INDEX "Portfolio_searchVector_idx" ON "Portfolio" USING GIN ("searchVector");
CREATE INDEX "UserProfile_handle_trgm_idx" ON "UserProfile" USING GIN ("handle" gin_trgm_ops);

-- B04 check constraints (free-string enums, B01-B03 style).
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_visibility_check" CHECK ("visibility" IN ('public','unlisted','private'));
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_handle_check" CHECK ("handle" IS NULL OR "handle" ~ '^[a-z][a-z0-9-]{1,28}[a-z0-9]$');
ALTER TABLE "Portfolio" ADD CONSTRAINT "Portfolio_status_check" CHECK ("status" IN ('draft','published','unpublished'));
ALTER TABLE "Portfolio" ADD CONSTRAINT "Portfolio_visibility_check" CHECK ("visibility" IN ('public','unlisted','private'));
ALTER TABLE "Portfolio" ADD CONSTRAINT "Portfolio_resume_visibility_check" CHECK ("resumeVisibility" IN ('public','private'));
ALTER TABLE "Portfolio" ADD CONSTRAINT "Portfolio_published_snapshot_check" CHECK ("status" <> 'published' OR "publishedSnapshot" IS NOT NULL);
ALTER TABLE "PortfolioSkill" ADD CONSTRAINT "PortfolioSkill_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "PortfolioSkill" ADD CONSTRAINT "PortfolioSkill_claimed_level_check" CHECK ("claimedLevel" IN ('beginner','intermediate','advanced'));
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_kind_check" CHECK ("kind" IN ('aptiverse','external'));
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_subject_check" CHECK (("kind" = 'aptiverse') = ("projectEnrollmentId" IS NOT NULL));
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_dates_check" CHECK ("endedAt" IS NULL OR "startedAt" IS NULL OR "endedAt" >= "startedAt");
ALTER TABLE "PortfolioContribution" ADD CONSTRAINT "PortfolioContribution_kind_check" CHECK ("kind" IN ('aptiverse','external'));
ALTER TABLE "PortfolioContribution" ADD CONSTRAINT "PortfolioContribution_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "PortfolioContribution" ADD CONSTRAINT "PortfolioContribution_subject_check" CHECK (("kind" = 'aptiverse') = ("submissionId" IS NOT NULL));
ALTER TABLE "PortfolioEvidence" ADD CONSTRAINT "PortfolioEvidence_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "EducationRecord" ADD CONSTRAINT "EducationRecord_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "EducationRecord" ADD CONSTRAINT "EducationRecord_years_check" CHECK ("endYear" IS NULL OR "startYear" IS NULL OR "endYear" >= "startYear");
ALTER TABLE "ExperienceRecord" ADD CONSTRAINT "ExperienceRecord_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "ExperienceRecord" ADD CONSTRAINT "ExperienceRecord_dates_check" CHECK ("endDate" IS NULL OR "startDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "CertificationRecord" ADD CONSTRAINT "CertificationRecord_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "CertificationRecord" ADD CONSTRAINT "CertificationRecord_dates_check" CHECK ("expiresAt" IS NULL OR "issuedAt" IS NULL OR "expiresAt" >= "issuedAt");
ALTER TABLE "SocialLink" ADD CONSTRAINT "SocialLink_visibility_check" CHECK ("visibility" IN ('public','private'));
ALTER TABLE "PortfolioPublication" ADD CONSTRAINT "PortfolioPublication_action_check" CHECK ("action" IN ('publish','unpublish'));
ALTER TABLE "PortfolioViewDaily" ADD CONSTRAINT "PortfolioViewDaily_counts_check" CHECK ("views" >= 0 AND "uniqueVisitors" >= 0 AND "projectClicks" >= 0 AND "evidenceClicks" >= 0 AND "contactClicks" >= 0 AND "shareClicks" >= 0 AND "resumeClicks" >= 0);
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_kind_check" CHECK ("kind" IN ('avatar','cover','resume'));
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_size_check" CHECK ("sizeBytes" > 0);
ALTER TABLE "PortfolioReport" ADD CONSTRAINT "PortfolioReport_status_check" CHECK ("status" IN ('open','reviewing','resolved','dismissed'));
