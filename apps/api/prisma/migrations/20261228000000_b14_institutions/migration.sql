-- B14 Institutions/Cohorts/Academic Operations: additive, non-destructive.
-- 21 new tables + Organization.capabilities + institution scope columns on
-- OrganizationInvitation (reused, B06) + cohortId on DiscussionThread
-- (cohort-private discussions, excluded from public feed/search) +
-- cohortId on Conversation (one GROUP conversation per cohort, B07 reuse).
-- B13 research is NOT built: no research tables; API gates research.
-- Institution roles live in InstitutionRoleAssignment/CohortMembership;
-- OrganizationMember.role keeps the B05/B06 vocabulary (owner/admin/member).

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "capabilities" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "OrganizationInvitation" ADD COLUMN     "cohortId" TEXT,
ADD COLUMN     "departmentId" TEXT,
ADD COLUMN     "programId" TEXT;

-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "cohortId" TEXT;

-- AlterTable
ALTER TABLE "DiscussionThread" ADD COLUMN     "cohortId" TEXT;

-- CreateTable
CREATE TABLE "InstitutionProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "institutionType" TEXT NOT NULL DEFAULT 'OTHER',
    "displayName" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "website" TEXT,
    "location" TEXT NOT NULL DEFAULT '',
    "academicTimezone" TEXT NOT NULL DEFAULT 'UTC',
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "verificationNote" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstitutionVerificationRequest" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "documentRefs" JSONB NOT NULL DEFAULT '[]',
    "note" TEXT NOT NULL DEFAULT '',
    "decisionReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionVerificationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "headUserId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicProgram" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "departmentId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "durationLabel" TEXT NOT NULL DEFAULT '',
    "coordinatorUserId" TEXT,
    "objectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicProgram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicTerm" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UPCOMING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cohort" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "departmentId" TEXT,
    "programId" TEXT,
    "termId" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "capacity" INTEGER,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cohort_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CohortMembership" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CohortMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstitutionRoleAssignment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "scopeType" TEXT NOT NULL DEFAULT 'INSTITUTION',
    "scopeId" TEXT NOT NULL DEFAULT '',
    "assignedById" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionRoleAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CohortCurriculum" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3),
    "assignedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CohortCurriculum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicAssignment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "categoryId" TEXT,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'ASSIGNMENT',
    "maxPoints" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "rubric" JSONB,
    "resources" JSONB,
    "opensAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3),
    "closesAt" TIMESTAMP(3),
    "latePolicy" TEXT NOT NULL DEFAULT 'ACCEPT_LATE',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentSubmission" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "submittedAt" TIMESTAMP(3),
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "currentRevisionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssignmentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentSubmissionRevision" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "content" JSONB NOT NULL DEFAULT '{}',
    "attachmentRefs" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssignmentSubmissionRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GradebookCategory" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GradebookCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicGrade" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "submissionId" TEXT,
    "gradedById" TEXT,
    "pointsAwarded" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'UNGRADED',
    "feedback" TEXT NOT NULL DEFAULT '',
    "releasedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicGrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GradeRevision" (
    "id" TEXT NOT NULL,
    "gradeId" TEXT NOT NULL,
    "previousValue" JSONB NOT NULL,
    "updatedValue" JSONB NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "changedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GradeRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceSession" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NOT_RECORDED',
    "recordedById" TEXT,
    "recordedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicEvent" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "cohortId" TEXT,
    "type" TEXT NOT NULL DEFAULT 'CLASS',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "location" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CohortAnnouncement" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CohortAnnouncement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicCompletionRecord" (
    "id" TEXT NOT NULL,
    "cohortId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "requirements" JSONB NOT NULL DEFAULT '{}',
    "issuedById" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicCompletionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstitutionResource" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "cohortId" TEXT,
    "cohortKey" TEXT NOT NULL DEFAULT '',
    "resourceId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'INSTITUTION',
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstitutionResource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionProfile_organizationId_key" ON "InstitutionProfile"("organizationId");

-- CreateIndex
CREATE INDEX "InstitutionProfile_verificationStatus_idx" ON "InstitutionProfile"("verificationStatus");

-- CreateIndex
CREATE INDEX "InstitutionVerificationRequest_organizationId_status_create_idx" ON "InstitutionVerificationRequest"("organizationId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "InstitutionVerificationRequest_status_createdAt_idx" ON "InstitutionVerificationRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Department_organizationId_status_idx" ON "Department"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Department_organizationId_code_key" ON "Department"("organizationId", "code");

-- CreateIndex
CREATE INDEX "AcademicProgram_organizationId_status_idx" ON "AcademicProgram"("organizationId", "status");

-- CreateIndex
CREATE INDEX "AcademicProgram_departmentId_status_idx" ON "AcademicProgram"("departmentId", "status");

-- CreateIndex
CREATE INDEX "AcademicTerm_organizationId_startsAt_idx" ON "AcademicTerm"("organizationId", "startsAt");

-- CreateIndex
CREATE INDEX "Cohort_organizationId_status_idx" ON "Cohort"("organizationId", "status");

-- CreateIndex
CREATE INDEX "Cohort_departmentId_status_idx" ON "Cohort"("departmentId", "status");

-- CreateIndex
CREATE INDEX "Cohort_programId_status_idx" ON "Cohort"("programId", "status");

-- CreateIndex
CREATE INDEX "Cohort_termId_status_idx" ON "Cohort"("termId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Cohort_organizationId_code_key" ON "Cohort"("organizationId", "code");

-- CreateIndex
CREATE INDEX "CohortMembership_userId_status_idx" ON "CohortMembership"("userId", "status");

-- CreateIndex
CREATE INDEX "CohortMembership_cohortId_status_role_idx" ON "CohortMembership"("cohortId", "status", "role");

-- CreateIndex
CREATE UNIQUE INDEX "CohortMembership_cohortId_userId_key" ON "CohortMembership"("cohortId", "userId");

-- CreateIndex
CREATE INDEX "InstitutionRoleAssignment_organizationId_userId_status_idx" ON "InstitutionRoleAssignment"("organizationId", "userId", "status");

-- CreateIndex
CREATE INDEX "InstitutionRoleAssignment_organizationId_scopeType_scopeId__idx" ON "InstitutionRoleAssignment"("organizationId", "scopeType", "scopeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionRoleAssignment_organizationId_userId_role_scopeT_key" ON "InstitutionRoleAssignment"("organizationId", "userId", "role", "scopeType", "scopeId");

-- CreateIndex
CREATE INDEX "CohortCurriculum_cohortId_position_idx" ON "CohortCurriculum"("cohortId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CohortCurriculum_cohortId_kind_refId_key" ON "CohortCurriculum"("cohortId", "kind", "refId");

-- CreateIndex
CREATE INDEX "AcademicAssignment_cohortId_status_dueAt_idx" ON "AcademicAssignment"("cohortId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "AcademicAssignment_organizationId_status_idx" ON "AcademicAssignment"("organizationId", "status");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_studentId_status_idx" ON "AssignmentSubmission"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AssignmentSubmission_assignmentId_studentId_key" ON "AssignmentSubmission"("assignmentId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "AssignmentSubmissionRevision_submissionId_versionNumber_key" ON "AssignmentSubmissionRevision"("submissionId", "versionNumber");

-- CreateIndex
CREATE INDEX "GradebookCategory_cohortId_position_idx" ON "GradebookCategory"("cohortId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "GradebookCategory_cohortId_name_key" ON "GradebookCategory"("cohortId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicGrade_submissionId_key" ON "AcademicGrade"("submissionId");

-- CreateIndex
CREATE INDEX "AcademicGrade_studentId_status_idx" ON "AcademicGrade"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicGrade_assignmentId_studentId_key" ON "AcademicGrade"("assignmentId", "studentId");

-- CreateIndex
CREATE INDEX "GradeRevision_gradeId_createdAt_idx" ON "GradeRevision"("gradeId", "createdAt");

-- CreateIndex
CREATE INDEX "AttendanceSession_cohortId_startsAt_idx" ON "AttendanceSession"("cohortId", "startsAt");

-- CreateIndex
CREATE INDEX "AttendanceRecord_studentId_status_idx" ON "AttendanceRecord"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_sessionId_studentId_key" ON "AttendanceRecord"("sessionId", "studentId");

-- CreateIndex
CREATE INDEX "AcademicEvent_organizationId_startsAt_idx" ON "AcademicEvent"("organizationId", "startsAt");

-- CreateIndex
CREATE INDEX "AcademicEvent_cohortId_startsAt_idx" ON "AcademicEvent"("cohortId", "startsAt");

-- CreateIndex
CREATE INDEX "CohortAnnouncement_cohortId_status_pinned_publishedAt_idx" ON "CohortAnnouncement"("cohortId", "status", "pinned", "publishedAt");

-- CreateIndex
CREATE INDEX "AcademicCompletionRecord_studentId_status_idx" ON "AcademicCompletionRecord"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicCompletionRecord_cohortId_studentId_key" ON "AcademicCompletionRecord"("cohortId", "studentId");

-- CreateIndex
CREATE INDEX "InstitutionResource_organizationId_scope_idx" ON "InstitutionResource"("organizationId", "scope");

-- CreateIndex
CREATE INDEX "InstitutionResource_cohortId_idx" ON "InstitutionResource"("cohortId");

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionResource_organizationId_cohortKey_resourceId_key" ON "InstitutionResource"("organizationId", "cohortKey", "resourceId");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_cohortId_status_idx" ON "OrganizationInvitation"("cohortId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_cohortId_key" ON "Conversation"("cohortId");

-- CreateIndex
CREATE INDEX "DiscussionThread_cohortId_status_lastActivityAt_idx" ON "DiscussionThread"("cohortId", "status", "lastActivityAt");

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_programId_fkey" FOREIGN KEY ("programId") REFERENCES "AcademicProgram"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionProfile" ADD CONSTRAINT "InstitutionProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionProfile" ADD CONSTRAINT "InstitutionProfile_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionVerificationRequest" ADD CONSTRAINT "InstitutionVerificationRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionVerificationRequest" ADD CONSTRAINT "InstitutionVerificationRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionVerificationRequest" ADD CONSTRAINT "InstitutionVerificationRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_headUserId_fkey" FOREIGN KEY ("headUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicProgram" ADD CONSTRAINT "AcademicProgram_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicProgram" ADD CONSTRAINT "AcademicProgram_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicProgram" ADD CONSTRAINT "AcademicProgram_coordinatorUserId_fkey" FOREIGN KEY ("coordinatorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_programId_fkey" FOREIGN KEY ("programId") REFERENCES "AcademicProgram"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_termId_fkey" FOREIGN KEY ("termId") REFERENCES "AcademicTerm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortMembership" ADD CONSTRAINT "CohortMembership_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortMembership" ADD CONSTRAINT "CohortMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortCurriculum" ADD CONSTRAINT "CohortCurriculum_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortCurriculum" ADD CONSTRAINT "CohortCurriculum_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "GradebookCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "AcademicAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmissionRevision" ADD CONSTRAINT "AssignmentSubmissionRevision_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradebookCategory" ADD CONSTRAINT "GradebookCategory_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "AcademicAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_gradedById_fkey" FOREIGN KEY ("gradedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradeRevision" ADD CONSTRAINT "GradeRevision_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "AcademicGrade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradeRevision" ADD CONSTRAINT "GradeRevision_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AttendanceSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortAnnouncement" ADD CONSTRAINT "CohortAnnouncement_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CohortAnnouncement" ADD CONSTRAINT "CohortAnnouncement_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_issuedById_fkey" FOREIGN KEY ("issuedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionResource" ADD CONSTRAINT "InstitutionResource_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionResource" ADD CONSTRAINT "InstitutionResource_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionResource" ADD CONSTRAINT "InstitutionResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionResource" ADD CONSTRAINT "InstitutionResource_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- B14 check constraints (validated string domains + shape rules; the
-- service layer validates first, these are the DB backstop).
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_capabilities_check"
  CHECK ("capabilities" <@ ARRAY['EMPLOYER','EDUCATIONAL_INSTITUTION','TRAINING_PROVIDER','RESEARCH_ORGANIZATION']::TEXT[]);
ALTER TABLE "InstitutionProfile" ADD CONSTRAINT "InstitutionProfile_type_check"
  CHECK ("institutionType" IN ('UNIVERSITY','COLLEGE','SCHOOL','TRAINING_PROVIDER','BOOTCAMP','OTHER'));
ALTER TABLE "InstitutionProfile" ADD CONSTRAINT "InstitutionProfile_verification_check"
  CHECK ("verificationStatus" IN ('UNVERIFIED','PENDING','VERIFIED','REJECTED'));
ALTER TABLE "InstitutionVerificationRequest" ADD CONSTRAINT "InstitutionVerificationRequest_status_check"
  CHECK ("status" IN ('PENDING','APPROVED','REJECTED','WITHDRAWN'));
-- At most one pending verification request per institution.
CREATE UNIQUE INDEX "InstitutionVerificationRequest_one_pending_idx"
  ON "InstitutionVerificationRequest" ("organizationId") WHERE "status" = 'PENDING';
ALTER TABLE "Department" ADD CONSTRAINT "Department_status_check" CHECK ("status" IN ('ACTIVE','ARCHIVED'));
ALTER TABLE "AcademicProgram" ADD CONSTRAINT "AcademicProgram_status_check" CHECK ("status" IN ('ACTIVE','ARCHIVED'));
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_status_check"
  CHECK ("status" IN ('UPCOMING','ACTIVE','COMPLETED','ARCHIVED'));
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_range_check" CHECK ("endsAt" > "startsAt");
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_status_check"
  CHECK ("status" IN ('DRAFT','OPEN_FOR_ENROLLMENT','ACTIVE','COMPLETED','ARCHIVED','CANCELLED'));
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_capacity_check" CHECK ("capacity" IS NULL OR "capacity" > 0);
ALTER TABLE "Cohort" ADD CONSTRAINT "Cohort_range_check"
  CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "endsAt" >= "startsAt");
ALTER TABLE "CohortMembership" ADD CONSTRAINT "CohortMembership_role_check"
  CHECK ("role" IN ('INSTITUTION_OWNER','INSTITUTION_ADMIN','ACADEMIC_DIRECTOR','DEPARTMENT_HEAD','PROGRAM_COORDINATOR','INSTRUCTOR','TEACHING_ASSISTANT','MENTOR','RESEARCH_COORDINATOR','STUDENT','OBSERVER'));
ALTER TABLE "CohortMembership" ADD CONSTRAINT "CohortMembership_status_check"
  CHECK ("status" IN ('ACTIVE','WITHDRAWN','COMPLETED','TRANSFERRED'));
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_role_check"
  CHECK ("role" IN ('INSTITUTION_OWNER','INSTITUTION_ADMIN','ACADEMIC_DIRECTOR','DEPARTMENT_HEAD','PROGRAM_COORDINATOR','INSTRUCTOR','TEACHING_ASSISTANT','MENTOR','RESEARCH_COORDINATOR','STUDENT','OBSERVER'));
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_scope_check"
  CHECK (("scopeType" = 'INSTITUTION' AND "scopeId" = '')
      OR ("scopeType" IN ('DEPARTMENT','PROGRAM','COHORT') AND "scopeId" <> ''));
ALTER TABLE "InstitutionRoleAssignment" ADD CONSTRAINT "InstitutionRoleAssignment_status_check"
  CHECK ("status" IN ('ACTIVE','REVOKED'));
ALTER TABLE "CohortCurriculum" ADD CONSTRAINT "CohortCurriculum_kind_check"
  CHECK ("kind" IN ('LEARNING_PATH','COURSE','TOPIC','PROJECT','RESOURCE','QUIZ'));
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_type_check"
  CHECK ("type" IN ('ASSIGNMENT','QUIZ','PROJECT','LAB','PRESENTATION','OTHER'));
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','CLOSED','ARCHIVED'));
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_late_check"
  CHECK ("latePolicy" IN ('ACCEPT_LATE','REJECT_LATE','ACCEPT_WITH_PENALTY'));
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_points_check" CHECK ("maxPoints" > 0);
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_window_check"
  CHECK (("opensAt" IS NULL OR "dueAt" IS NULL OR "opensAt" <= "dueAt")
     AND ("dueAt" IS NULL OR "closesAt" IS NULL OR "dueAt" <= "closesAt"));
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_status_check"
  CHECK ("status" IN ('DRAFT','SUBMITTED','LATE','RETURNED'));
ALTER TABLE "GradebookCategory" ADD CONSTRAINT "GradebookCategory_weight_check"
  CHECK ("weight" >= 0 AND "weight" <= 100);
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_status_check"
  CHECK ("status" IN ('UNGRADED','MISSING','SUBMITTED','EXCUSED','GRADED','RELEASED'));
-- Points exist exactly for GRADED/RELEASED; ungraded is never a hidden zero.
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_points_shape_check"
  CHECK (("status" IN ('GRADED','RELEASED')) = ("pointsAwarded" IS NOT NULL));
ALTER TABLE "AcademicGrade" ADD CONSTRAINT "AcademicGrade_points_check"
  CHECK ("pointsAwarded" IS NULL OR "pointsAwarded" >= 0);
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_status_check"
  CHECK ("status" IN ('SCHEDULED','OPEN','CLOSED','CANCELLED'));
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_range_check" CHECK ("endsAt" > "startsAt");
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_status_check"
  CHECK ("status" IN ('PRESENT','ABSENT','LATE','EXCUSED','NOT_RECORDED'));
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_type_check"
  CHECK ("type" IN ('CLASS','EXAM','DEADLINE','HOLIDAY','WORKSHOP','OTHER'));
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_status_check"
  CHECK ("status" IN ('SCHEDULED','CANCELLED'));
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_range_check" CHECK ("endsAt" > "startsAt");
ALTER TABLE "CohortAnnouncement" ADD CONSTRAINT "CohortAnnouncement_status_check"
  CHECK ("status" IN ('DRAFT','PUBLISHED','ARCHIVED'));
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_status_check"
  CHECK ("status" IN ('ISSUED','REVOKED'));
ALTER TABLE "InstitutionResource" ADD CONSTRAINT "InstitutionResource_scope_check"
  CHECK (("scope" = 'INSTITUTION' AND "cohortId" IS NULL AND "cohortKey" = '')
      OR ("scope" = 'COHORT' AND "cohortId" IS NOT NULL AND "cohortKey" = "cohortId"));

-- Append-only academic history (B12 pattern): submission revisions and
-- grade revisions are never edited or deleted by the application.
CREATE OR REPLACE FUNCTION aptiverse_b14_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'append-only table: % on % is not allowed', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "AssignmentSubmissionRevision_append_only" BEFORE UPDATE OR DELETE ON "AssignmentSubmissionRevision"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b14_append_only();
CREATE TRIGGER "GradeRevision_append_only" BEFORE UPDATE OR DELETE ON "GradeRevision"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b14_append_only();

-- Institution members who are not owner/admin carry OrganizationMember
-- role 'member': outside the B05/B06 recruitment vocabulary, so
-- recruitment grantFor() denies them every hiring permission. Extend
-- the B06 role domain additively (drop/re-add, B06 pattern).
ALTER TABLE "OrganizationMember" DROP CONSTRAINT IF EXISTS "OrganizationMember_role_check";
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_role_check"
  CHECK ("role" IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer','member'));

-- Institution invitations reuse OrganizationInvitation with role holding
-- an institution role; extend the B06 role domain additively.
ALTER TABLE "OrganizationInvitation" DROP CONSTRAINT IF EXISTS "OrganizationInvitation_role_check";
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_role_check"
  CHECK ("role" IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer',
    'INSTITUTION_OWNER','INSTITUTION_ADMIN','ACADEMIC_DIRECTOR','DEPARTMENT_HEAD',
    'PROGRAM_COORDINATOR','INSTRUCTOR','TEACHING_ASSISTANT','MENTOR',
    'RESEARCH_COORDINATOR','STUDENT','OBSERVER'));
