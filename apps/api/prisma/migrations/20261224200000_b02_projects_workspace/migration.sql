-- B02 Project Management & Workspace (additive; B01 FTS objects untouched)
-- AlterTable
ALTER TABLE "SkillEvidence" ADD COLUMN     "projectId" TEXT,
ALTER COLUMN "taskId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "projectEnrollmentId" TEXT,
ALTER COLUMN "taskId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SubmissionRevision" ADD COLUMN     "deploymentUrl" TEXT,
ADD COLUMN     "readmeUrl" TEXT,
ADD COLUMN     "repositoryUrl" TEXT,
ALTER COLUMN "prUrl" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'beginner',
    "mode" TEXT NOT NULL DEFAULT 'guided',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "ownerId" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "estimatedHoursMin" INTEGER,
    "estimatedHoursMax" INTEGER,
    "functionalRequirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "nonFunctionalRequirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "architecture" JSONB,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Technology" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Technology_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectTechnology" (
    "projectId" TEXT NOT NULL,
    "technologyId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProjectTechnology_pkey" PRIMARY KEY ("projectId","technologyId")
);

-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectSkill" (
    "projectId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'required',
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProjectSkill_pkey" PRIMARY KEY ("projectId","skillId","kind")
);

-- CreateTable
CREATE TABLE "ProjectMilestone" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "estimatedHours" DOUBLE PRECISION,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectTask" (
    "id" TEXT NOT NULL,
    "milestoneId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectResource" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "resourceId" TEXT,
    "title" TEXT NOT NULL,
    "sourceLabel" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'documentation',
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProjectResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectEnrollment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "repositoryUrl" TEXT,
    "repositoryBranch" TEXT,
    "deploymentUrl" TEXT,
    "readmeUrl" TEXT,
    "summary" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedProject" (
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedProject_pkey" PRIMARY KEY ("userId","projectId")
);

-- CreateTable
CREATE TABLE "ProjectTaskProgress" (
    "enrollmentId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectTaskProgress_pkey" PRIMARY KEY ("enrollmentId","taskId")
);

-- CreateTable
CREATE TABLE "ProjectWorkspaceItem" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectWorkspaceItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

-- CreateIndex
CREATE INDEX "Project_status_visibility_idx" ON "Project"("status", "visibility");

-- CreateIndex
CREATE INDEX "Project_category_level_idx" ON "Project"("category", "level");

-- CreateIndex
CREATE INDEX "Project_ownerId_idx" ON "Project"("ownerId");

-- CreateIndex
CREATE INDEX "Project_featured_status_idx" ON "Project"("featured", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Technology_slug_key" ON "Technology"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Technology_name_key" ON "Technology"("name");

-- CreateIndex
CREATE INDEX "ProjectTechnology_technologyId_idx" ON "ProjectTechnology"("technologyId");

-- CreateIndex
CREATE UNIQUE INDEX "Skill_slug_key" ON "Skill"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Skill_name_key" ON "Skill"("name");

-- CreateIndex
CREATE INDEX "ProjectSkill_skillId_kind_idx" ON "ProjectSkill"("skillId", "kind");

-- CreateIndex
CREATE INDEX "ProjectMilestone_projectId_position_idx" ON "ProjectMilestone"("projectId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMilestone_projectId_position_key" ON "ProjectMilestone"("projectId", "position");

-- CreateIndex
CREATE INDEX "ProjectTask_milestoneId_position_idx" ON "ProjectTask"("milestoneId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTask_milestoneId_position_key" ON "ProjectTask"("milestoneId", "position");

-- CreateIndex
CREATE INDEX "ProjectResource_projectId_position_idx" ON "ProjectResource"("projectId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectResource_projectId_position_key" ON "ProjectResource"("projectId", "position");

-- CreateIndex
CREATE INDEX "ProjectEnrollment_userId_status_idx" ON "ProjectEnrollment"("userId", "status");

-- CreateIndex
CREATE INDEX "ProjectEnrollment_projectId_status_idx" ON "ProjectEnrollment"("projectId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectEnrollment_userId_projectId_key" ON "ProjectEnrollment"("userId", "projectId");

-- CreateIndex
CREATE INDEX "SavedProject_userId_createdAt_idx" ON "SavedProject"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ProjectTaskProgress_enrollmentId_status_idx" ON "ProjectTaskProgress"("enrollmentId", "status");

-- CreateIndex
CREATE INDEX "ProjectWorkspaceItem_enrollmentId_kind_position_idx" ON "ProjectWorkspaceItem"("enrollmentId", "kind", "position");

-- CreateIndex
CREATE INDEX "SkillEvidence_projectId_idx" ON "SkillEvidence"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "Submission_projectEnrollmentId_key" ON "Submission"("projectEnrollmentId");

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_projectEnrollmentId_fkey" FOREIGN KEY ("projectEnrollmentId") REFERENCES "ProjectEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTechnology" ADD CONSTRAINT "ProjectTechnology_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTechnology" ADD CONSTRAINT "ProjectTechnology_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "Technology"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectSkill" ADD CONSTRAINT "ProjectSkill_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectSkill" ADD CONSTRAINT "ProjectSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMilestone" ADD CONSTRAINT "ProjectMilestone_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTask" ADD CONSTRAINT "ProjectTask_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "ProjectMilestone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectResource" ADD CONSTRAINT "ProjectResource_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectResource" ADD CONSTRAINT "ProjectResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEnrollment" ADD CONSTRAINT "ProjectEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEnrollment" ADD CONSTRAINT "ProjectEnrollment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedProject" ADD CONSTRAINT "SavedProject_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedProject" ADD CONSTRAINT "SavedProject_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTaskProgress" ADD CONSTRAINT "ProjectTaskProgress_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "ProjectEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTaskProgress" ADD CONSTRAINT "ProjectTaskProgress_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "ProjectTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectWorkspaceItem" ADD CONSTRAINT "ProjectWorkspaceItem_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "ProjectEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- B02 full-text search for projects (same pattern as B01): weighted
-- generated tsvector (A=title, B=category/slug, C=summary+description) + GIN,
-- plus a trigram title index for prefix/typo tolerance.
ALTER TABLE "Project" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("category",'') || ' ' || coalesce("slug",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("summary",'') || ' ' || coalesce("description",'')), 'C')
  ) STORED;
CREATE INDEX "Project_searchVector_idx" ON "Project" USING GIN ("searchVector");
CREATE INDEX "Project_title_trgm_idx" ON "Project" USING GIN ("title" gin_trgm_ops);

-- Domain guards (free-string enums validated in API + DB backstop).
ALTER TABLE "Project" ADD CONSTRAINT "Project_status_check"
  CHECK ("status" IN ('draft','published','archived'));
ALTER TABLE "Project" ADD CONSTRAINT "Project_level_check"
  CHECK ("level" IN ('beginner','intermediate','advanced'));
ALTER TABLE "Project" ADD CONSTRAINT "Project_mode_check"
  CHECK ("mode" IN ('guided','independent'));
ALTER TABLE "Project" ADD CONSTRAINT "Project_visibility_check"
  CHECK ("visibility" IN ('public','private'));
ALTER TABLE "Project" ADD CONSTRAINT "Project_hours_check"
  CHECK (("estimatedHoursMin" IS NULL OR "estimatedHoursMin" >= 0)
     AND ("estimatedHoursMax" IS NULL OR "estimatedHoursMax" >= 0)
     AND ("estimatedHoursMin" IS NULL OR "estimatedHoursMax" IS NULL
          OR "estimatedHoursMax" >= "estimatedHoursMin"));
ALTER TABLE "Project" ADD CONSTRAINT "Project_private_owner_check"
  CHECK ("visibility" <> 'private' OR "ownerId" IS NOT NULL);
ALTER TABLE "ProjectSkill" ADD CONSTRAINT "ProjectSkill_kind_check"
  CHECK ("kind" IN ('required','prerequisite'));
ALTER TABLE "ProjectEnrollment" ADD CONSTRAINT "ProjectEnrollment_status_check"
  CHECK ("status" IN ('active','paused','archived','completed'));
ALTER TABLE "ProjectTaskProgress" ADD CONSTRAINT "ProjectTaskProgress_status_check"
  CHECK ("status" IN ('pending','in_progress','completed'));
ALTER TABLE "ProjectWorkspaceItem" ADD CONSTRAINT "ProjectWorkspaceItem_kind_check"
  CHECK ("kind" IN ('note','test_case','deliverable','architecture_decision','custom_task'));
ALTER TABLE "ProjectWorkspaceItem" ADD CONSTRAINT "ProjectWorkspaceItem_status_check"
  CHECK ("status" IN ('open','passed','failed','done'));
ALTER TABLE "ProjectMilestone" ADD CONSTRAINT "ProjectMilestone_position_check"
  CHECK ("position" >= 1);
ALTER TABLE "ProjectTask" ADD CONSTRAINT "ProjectTask_position_check"
  CHECK ("position" >= 1);

-- Shared review/evidence engine: exactly one subject per submission/evidence.
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_subject_check"
  CHECK (("taskId" IS NOT NULL) <> ("projectEnrollmentId" IS NOT NULL));
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_subject_check"
  CHECK (("taskId" IS NOT NULL) <> ("projectId" IS NOT NULL));
ALTER TABLE "SubmissionRevision" ADD CONSTRAINT "SubmissionRevision_url_check"
  CHECK ("prUrl" IS NOT NULL OR "repositoryUrl" IS NOT NULL
      OR "deploymentUrl" IS NOT NULL OR "readmeUrl" IS NOT NULL);
