-- B09 Curriculum Studio / LCMS: additive, non-destructive.
-- Migration-owned FTS/trigram index drops from migrate diff are stripped
-- (those indexes live only in earlier migrations, B01 pattern).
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

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- DropIndex

-- AlterTable

-- AlterTable

-- AlterTable
ALTER TABLE "LearningPath" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "audience" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'General',
ADD COLUMN     "difficulty" TEXT NOT NULL DEFAULT 'beginner',
ADD COLUMN     "durationHours" DOUBLE PRECISION,
ADD COLUMN     "editorialStatus" TEXT NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "outcomes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "ownerId" TEXT,
ADD COLUMN     "publishedVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1;

-- AlterTable

-- AlterTable

-- AlterTable

-- AlterTable

-- AlterTable
ALTER TABLE "Resource" ADD COLUMN     "attribution" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "license" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "linkStatus" TEXT NOT NULL DEFAULT 'unchecked',
ADD COLUMN     "ownerId" TEXT,
ADD COLUMN     "visibility" TEXT NOT NULL DEFAULT 'public';

-- AlterTable
ALTER TABLE "Topic" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "difficulty" TEXT NOT NULL DEFAULT 'beginner',
ADD COLUMN     "editorialStatus" TEXT NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "estimatedMinutes" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "moduleId" TEXT,
ADD COLUMN     "ownerId" TEXT,
ADD COLUMN     "publishedVersionId" TEXT,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "summary" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "TopicProgress" ADD COLUMN     "completedVersionNumber" INTEGER;

-- CreateTable
CREATE TABLE "CurriculumRoleAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "grantedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumRoleAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'General',
    "difficulty" TEXT NOT NULL DEFAULT 'beginner',
    "audience" TEXT NOT NULL DEFAULT '',
    "durationHours" DOUBLE PRECISION,
    "thumbnailAssetId" TEXT,
    "editorialStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "ownerId" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedVersion" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PathCourse" (
    "pathId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PathCourse_pkey" PRIMARY KEY ("pathId","courseId")
);

-- CreateTable
CREATE TABLE "CurriculumModule" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    "editorialStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "ownerId" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumModule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumObjective" (
    "id" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumObjective_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumPrerequisite" (
    "id" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumPrerequisite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumSkillLink" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'taught',
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CurriculumSkillLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonDraft" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "document" JSONB NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "baseVersionNumber" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonVersion" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "document" JSONB NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'snapshot',
    "changeKind" TEXT NOT NULL DEFAULT 'minor',
    "notes" TEXT NOT NULL DEFAULT '',
    "authorId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentVersion" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "passingPercent" INTEGER NOT NULL DEFAULT 70,
    "maxAttempts" INTEGER,
    "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssessmentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentQuestion" (
    "id" TEXT NOT NULL,
    "assessmentVersionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "kind" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL DEFAULT '[]',
    "correct" JSONB NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "points" INTEGER NOT NULL DEFAULT 1,
    "difficulty" TEXT NOT NULL DEFAULT 'beginner',

    CONSTRAINT "AssessmentQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assessmentVersionId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "scorePercent" DOUBLE PRECISION NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssessmentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExerciseVersion" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "problem" TEXT NOT NULL DEFAULT '',
    "instructions" TEXT NOT NULL DEFAULT '',
    "difficulty" TEXT NOT NULL DEFAULT 'beginner',
    "language" TEXT NOT NULL DEFAULT 'javascript',
    "starterCode" TEXT NOT NULL DEFAULT '',
    "inputSpec" TEXT NOT NULL DEFAULT '',
    "outputSpec" TEXT NOT NULL DEFAULT '',
    "constraints" TEXT NOT NULL DEFAULT '',
    "hints" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "referenceSolution" TEXT NOT NULL DEFAULT '',
    "publicTests" JSONB NOT NULL DEFAULT '[]',
    "privateTests" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExerciseVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExerciseAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "exerciseVersionId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExerciseAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonResource" (
    "topicId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "required" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LessonResource_pkey" PRIMARY KEY ("topicId","resourceId")
);

-- CreateTable
CREATE TABLE "ContentAsset" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "altText" TEXT NOT NULL DEFAULT '',
    "fileName" TEXT NOT NULL DEFAULT '',
    "externalUrl" TEXT,
    "contentBase64" TEXT,
    "checksum" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'private',
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentReviewRequest" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "lessonVersionId" TEXT,
    "snapshot" JSONB,
    "submittedById" TEXT NOT NULL,
    "assigneeId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "round" INTEGER NOT NULL DEFAULT 1,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentReviewRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentReviewFeedback" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "blockId" TEXT,
    "text" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentReviewFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentPublication" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "versionNumber" INTEGER,
    "actorId" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledPublication" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "lessonVersionId" TEXT,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "createdById" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduledPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumGeneration" (
    "id" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'simulation-template',
    "input" JSONB NOT NULL,
    "output" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CurriculumRoleAssignment_role_idx" ON "CurriculumRoleAssignment"("role");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumRoleAssignment_userId_role_key" ON "CurriculumRoleAssignment"("userId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "Course"("slug");

-- CreateIndex
CREATE INDEX "Course_editorialStatus_idx" ON "Course"("editorialStatus");

-- CreateIndex
CREATE INDEX "PathCourse_pathId_position_idx" ON "PathCourse"("pathId", "position");

-- CreateIndex
CREATE INDEX "PathCourse_courseId_idx" ON "PathCourse"("courseId");

-- CreateIndex
CREATE INDEX "CurriculumModule_courseId_position_idx" ON "CurriculumModule"("courseId", "position");

-- CreateIndex
CREATE INDEX "CurriculumModule_editorialStatus_idx" ON "CurriculumModule"("editorialStatus");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumModule_courseId_slug_key" ON "CurriculumModule"("courseId", "slug");

-- CreateIndex
CREATE INDEX "CurriculumObjective_ownerType_ownerId_position_idx" ON "CurriculumObjective"("ownerType", "ownerId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumObjective_ownerType_ownerId_text_key" ON "CurriculumObjective"("ownerType", "ownerId", "text");

-- CreateIndex
CREATE INDEX "CurriculumPrerequisite_sourceType_sourceId_idx" ON "CurriculumPrerequisite"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "CurriculumPrerequisite_targetType_targetId_idx" ON "CurriculumPrerequisite"("targetType", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumPrerequisite_sourceType_sourceId_targetType_targe_key" ON "CurriculumPrerequisite"("sourceType", "sourceId", "targetType", "targetId");

-- CreateIndex
CREATE INDEX "CurriculumSkillLink_entityType_entityId_idx" ON "CurriculumSkillLink"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "CurriculumSkillLink_skillId_kind_idx" ON "CurriculumSkillLink"("skillId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumSkillLink_entityType_entityId_skillId_kind_key" ON "CurriculumSkillLink"("entityType", "entityId", "skillId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "LessonDraft_topicId_key" ON "LessonDraft"("topicId");

-- CreateIndex
CREATE INDEX "LessonDraft_authorId_updatedAt_idx" ON "LessonDraft"("authorId", "updatedAt");

-- CreateIndex
CREATE INDEX "LessonVersion_topicId_status_idx" ON "LessonVersion"("topicId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "LessonVersion_topicId_versionNumber_key" ON "LessonVersion"("topicId", "versionNumber");

-- CreateIndex
CREATE INDEX "AssessmentVersion_topicId_status_idx" ON "AssessmentVersion"("topicId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentVersion_topicId_versionNumber_key" ON "AssessmentVersion"("topicId", "versionNumber");

-- CreateIndex
CREATE INDEX "AssessmentQuestion_assessmentVersionId_position_idx" ON "AssessmentQuestion"("assessmentVersionId", "position");

-- CreateIndex
CREATE INDEX "AssessmentAttempt_userId_assessmentVersionId_createdAt_idx" ON "AssessmentAttempt"("userId", "assessmentVersionId", "createdAt");

-- CreateIndex
CREATE INDEX "AssessmentAttempt_assessmentVersionId_passed_idx" ON "AssessmentAttempt"("assessmentVersionId", "passed");

-- CreateIndex
CREATE INDEX "ExerciseVersion_topicId_status_idx" ON "ExerciseVersion"("topicId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ExerciseVersion_topicId_versionNumber_key" ON "ExerciseVersion"("topicId", "versionNumber");

-- CreateIndex
CREATE INDEX "ExerciseAttempt_userId_exerciseVersionId_createdAt_idx" ON "ExerciseAttempt"("userId", "exerciseVersionId", "createdAt");

-- CreateIndex
CREATE INDEX "LessonResource_resourceId_idx" ON "LessonResource"("resourceId");

-- CreateIndex
CREATE INDEX "ContentAsset_ownerId_kind_idx" ON "ContentAsset"("ownerId", "kind");

-- CreateIndex
CREATE INDEX "ContentAsset_visibility_status_idx" ON "ContentAsset"("visibility", "status");

-- CreateIndex
CREATE INDEX "ContentReviewRequest_entityType_entityId_createdAt_idx" ON "ContentReviewRequest"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "ContentReviewRequest_status_assigneeId_idx" ON "ContentReviewRequest"("status", "assigneeId");

-- CreateIndex
CREATE INDEX "ContentReviewFeedback_reviewRequestId_createdAt_idx" ON "ContentReviewFeedback"("reviewRequestId", "createdAt");

-- CreateIndex
CREATE INDEX "ContentPublication_entityType_entityId_createdAt_idx" ON "ContentPublication"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "ScheduledPublication_status_scheduledFor_idx" ON "ScheduledPublication"("status", "scheduledFor");

-- CreateIndex
CREATE INDEX "ScheduledPublication_entityType_entityId_idx" ON "ScheduledPublication"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "CurriculumAuditLog_entityType_entityId_createdAt_idx" ON "CurriculumAuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "CurriculumAuditLog_actorId_createdAt_idx" ON "CurriculumAuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "CurriculumGeneration_requestedById_createdAt_idx" ON "CurriculumGeneration"("requestedById", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Topic_publishedVersionId_key" ON "Topic"("publishedVersionId");

-- CreateIndex
CREATE INDEX "Topic_moduleId_position_idx" ON "Topic"("moduleId", "position");

-- CreateIndex
CREATE INDEX "Topic_editorialStatus_idx" ON "Topic"("editorialStatus");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "CurriculumModule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_publishedVersionId_fkey" FOREIGN KEY ("publishedVersionId") REFERENCES "LessonVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumRoleAssignment" ADD CONSTRAINT "CurriculumRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PathCourse" ADD CONSTRAINT "PathCourse_pathId_fkey" FOREIGN KEY ("pathId") REFERENCES "LearningPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PathCourse" ADD CONSTRAINT "PathCourse_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumModule" ADD CONSTRAINT "CurriculumModule_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumSkillLink" ADD CONSTRAINT "CurriculumSkillLink_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonDraft" ADD CONSTRAINT "LessonDraft_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonDraft" ADD CONSTRAINT "LessonDraft_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonVersion" ADD CONSTRAINT "LessonVersion_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonVersion" ADD CONSTRAINT "LessonVersion_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentVersion" ADD CONSTRAINT "AssessmentVersion_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentQuestion" ADD CONSTRAINT "AssessmentQuestion_assessmentVersionId_fkey" FOREIGN KEY ("assessmentVersionId") REFERENCES "AssessmentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_assessmentVersionId_fkey" FOREIGN KEY ("assessmentVersionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseVersion" ADD CONSTRAINT "ExerciseVersion_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseAttempt" ADD CONSTRAINT "ExerciseAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseAttempt" ADD CONSTRAINT "ExerciseAttempt_exerciseVersionId_fkey" FOREIGN KEY ("exerciseVersionId") REFERENCES "ExerciseVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonResource" ADD CONSTRAINT "LessonResource_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonResource" ADD CONSTRAINT "LessonResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentAsset" ADD CONSTRAINT "ContentAsset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReviewRequest" ADD CONSTRAINT "ContentReviewRequest_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReviewRequest" ADD CONSTRAINT "ContentReviewRequest_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReviewFeedback" ADD CONSTRAINT "ContentReviewFeedback_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ContentReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReviewFeedback" ADD CONSTRAINT "ContentReviewFeedback_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumAuditLog" ADD CONSTRAINT "CurriculumAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumGeneration" ADD CONSTRAINT "CurriculumGeneration_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- B09 backfill (non-destructive): legacy live => PUBLISHED editorial state.
UPDATE "LearningPath" SET "editorialStatus"='PUBLISHED', "publishedVersion"=1 WHERE "status"='live';
UPDATE "Topic" SET "editorialStatus"='PUBLISHED' WHERE "status"='live';
UPDATE "Topic" SET "editorialStatus"='ARCHIVED' WHERE "status"='archived';
UPDATE "LearningPath" SET "editorialStatus"='ARCHIVED' WHERE "status"='archived';

-- Check constraints (free-string enums, B01 style)
ALTER TABLE "LearningPath" ADD CONSTRAINT "LearningPath_editorial_check" CHECK ("editorialStatus" IN ('DRAFT','IN_REVIEW','CHANGES_REQUESTED','APPROVED','PUBLISHED','ARCHIVED'));
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_editorial_check" CHECK ("editorialStatus" IN ('DRAFT','IN_REVIEW','CHANGES_REQUESTED','APPROVED','PUBLISHED','ARCHIVED'));
ALTER TABLE "Course" ADD CONSTRAINT "Course_editorial_check" CHECK ("editorialStatus" IN ('DRAFT','IN_REVIEW','CHANGES_REQUESTED','APPROVED','PUBLISHED','ARCHIVED'));
ALTER TABLE "CurriculumModule" ADD CONSTRAINT "Module_editorial_check" CHECK ("editorialStatus" IN ('DRAFT','IN_REVIEW','CHANGES_REQUESTED','APPROVED','PUBLISHED','ARCHIVED'));
ALTER TABLE "CurriculumRoleAssignment" ADD CONSTRAINT "CurriculumRole_check" CHECK ("role" IN ('CURRICULUM_ADMIN','CURRICULUM_ARCHITECT','CONTENT_AUTHOR','CONTENT_REVIEWER','CONTENT_PUBLISHER'));
ALTER TABLE "CurriculumPrerequisite" ADD CONSTRAINT "Prereq_no_self_check" CHECK (NOT ("sourceType"="targetType" AND "sourceId"="targetId"));
ALTER TABLE "CurriculumSkillLink" ADD CONSTRAINT "SkillLink_kind_check" CHECK ("kind" IN ('taught','required','assessed'));
ALTER TABLE "AssessmentVersion" ADD CONSTRAINT "Assessment_status_check" CHECK ("status" IN ('draft','published','archived'));
ALTER TABLE "ExerciseVersion" ADD CONSTRAINT "Exercise_status_check" CHECK ("status" IN ('draft','published','archived'));
ALTER TABLE "ContentReviewRequest" ADD CONSTRAINT "ContentReview_status_check" CHECK ("status" IN ('pending','changes_requested','approved','cancelled'));
ALTER TABLE "ScheduledPublication" ADD CONSTRAINT "Scheduled_status_check" CHECK ("status" IN ('scheduled','cancelled','published','failed'));
ALTER TABLE "ContentAsset" ADD CONSTRAINT "ContentAsset_visibility_check" CHECK ("visibility" IN ('private','published'));
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_visibility_check" CHECK ("visibility" IN ('public','curriculum'));

-- LessonVersion immutability: document/identity frozen, status may move.
CREATE OR REPLACE FUNCTION b09_lesson_version_immutable() RETURNS trigger AS $$
BEGIN
  IF NEW."document" IS DISTINCT FROM OLD."document"
     OR NEW."versionNumber" <> OLD."versionNumber"
     OR NEW."topicId" <> OLD."topicId"
     OR NEW."authorId" <> OLD."authorId" THEN
    RAISE EXCEPTION 'LessonVersion is immutable';
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER "LessonVersion_immutable" BEFORE UPDATE ON "LessonVersion"
  FOR EACH ROW EXECUTE FUNCTION b09_lesson_version_immutable();

-- Curriculum audit append-only.
CREATE OR REPLACE FUNCTION b09_audit_append_only() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'CurriculumAuditLog is append-only'; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER "CurriculumAuditLog_append_only" BEFORE UPDATE OR DELETE ON "CurriculumAuditLog"
  FOR EACH ROW EXECUTE FUNCTION b09_audit_append_only();
