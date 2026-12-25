-- B10 Administration / Operations / RBAC / Moderation: additive, non-destructive.
-- CreateTable
CREATE TABLE "PlatformRole" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isPrivileged" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformPermission" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "namespace" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isPrivileged" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PlatformPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformRolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "PlatformRolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "PlatformRoleAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'platform',
    "reason" TEXT NOT NULL,
    "grantedById" TEXT,
    "expiresAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,
    "revokeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformRoleAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentReport" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetUserId" TEXT,
    "targetOrganizationId" TEXT,
    "targetJobId" TEXT,
    "targetPortfolioId" TEXT,
    "targetResourceId" TEXT,
    "targetProjectId" TEXT,
    "targetMessageId" TEXT,
    "targetTopicId" TEXT,
    "targetSubmissionId" TEXT,
    "category" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'open',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationCase" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "subjectUserId" TEXT,
    "organizationId" TEXT,
    "assigneeId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'report',
    "summary" TEXT NOT NULL DEFAULT '',
    "findings" TEXT,
    "resolution" TEXT,
    "dedupeKey" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "reopenedCount" INTEGER NOT NULL DEFAULT 0,
    "escalatedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModerationCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationCaseReport" (
    "caseId" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "linkedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationCaseReport_pkey" PRIMARY KEY ("caseId","reportId")
);

-- CreateTable
CREATE TABLE "ModerationCaseAssignment" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "assigneeId" TEXT,
    "previousAssigneeId" TEXT,
    "assignedById" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationCaseAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationEvidence" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "snapshot" JSONB,
    "sourceType" TEXT,
    "sourceId" TEXT,
    "integrityHash" TEXT NOT NULL,
    "capturedById" TEXT,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visibility" TEXT NOT NULL DEFAULT 'restricted',
    "retentionUntil" TIMESTAMP(3),
    "redacted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationNote" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'note',
    "body" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "editedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModerationNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationNoteRevision" (
    "id" TEXT NOT NULL,
    "noteId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "previousBody" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationNoteRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationDecision" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'recorded',
    "rationale" TEXT NOT NULL,
    "policyRefs" JSONB NOT NULL DEFAULT '[]',
    "scope" JSONB,
    "durationDays" INTEGER,
    "decidedById" TEXT NOT NULL,
    "approvalId" TEXT,
    "idempotencyKey" TEXT,
    "executedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModerationDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnforcementAction" (
    "id" TEXT NOT NULL,
    "caseId" TEXT,
    "decisionId" TEXT,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "targetUserId" TEXT,
    "targetOrganizationId" TEXT,
    "targetJobId" TEXT,
    "targetPortfolioId" TEXT,
    "targetResourceId" TEXT,
    "targetProjectId" TEXT,
    "targetTopicId" TEXT,
    "targetPathId" TEXT,
    "reason" TEXT NOT NULL,
    "policyRef" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "appliedById" TEXT,
    "reversedById" TEXT,
    "reversedAt" TIMESTAMP(3),
    "reverseReason" TEXT,
    "previousState" JSONB,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnforcementAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationAppeal" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "enforcementId" TEXT,
    "decisionId" TEXT,
    "caseId" TEXT,
    "appellantId" TEXT NOT NULL,
    "organizationId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "explanation" TEXT NOT NULL,
    "assigneeId" TEXT,
    "outcome" TEXT,
    "outcomeReason" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModerationAppeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecurityIncident" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'SEV-3',
    "status" TEXT NOT NULL DEFAULT 'open',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "ownerId" TEXT,
    "containment" TEXT,
    "resolution" TEXT,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "containedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecurityIncidentUpdate" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "authorId" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'note',
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityIncidentUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT,
    "outcome" TEXT NOT NULL DEFAULT 'success',
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "requestId" TEXT,
    "ipMasked" TEXT,
    "prevHash" TEXT,
    "hash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "PlatformSettingHistory" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB NOT NULL,
    "actorId" TEXT,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformSettingHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureFlag" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "rolloutPercent" INTEGER NOT NULL DEFAULT 0,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "audience" JSONB NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureFlagHistory" (
    "id" TEXT NOT NULL,
    "flagId" TEXT NOT NULL,
    "before" JSONB NOT NULL,
    "after" JSONB NOT NULL,
    "actorId" TEXT,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeatureFlagHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformAnnouncement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" TEXT NOT NULL DEFAULT 'all',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "publishAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "authorId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformAnnouncement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HighRiskApproval" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "params" JSONB NOT NULL,
    "paramsHash" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "approverId" TEXT,
    "decisionReason" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),
    "executedAt" TIMESTAMP(3),
    "executionResult" JSONB,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HighRiskApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminExportRequest" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending_approval',
    "params" JSONB NOT NULL DEFAULT '{}',
    "requestedById" TEXT NOT NULL,
    "approvalId" TEXT,
    "storageKey" TEXT,
    "sizeBytes" INTEGER,
    "rowCount" INTEGER,
    "errorCode" TEXT,
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminExportRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationsJobRun" (
    "id" TEXT NOT NULL,
    "jobKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'running',
    "trigger" TEXT NOT NULL DEFAULT 'manual',
    "triggeredById" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "summary" JSONB,
    "errorCode" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OperationsJobRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigneeId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicketMessage" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "internal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicketMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformRole_key_key" ON "PlatformRole"("key");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformPermission_key_key" ON "PlatformPermission"("key");

-- CreateIndex
CREATE INDEX "PlatformPermission_namespace_idx" ON "PlatformPermission"("namespace");

-- CreateIndex
CREATE INDEX "PlatformRolePermission_permissionId_idx" ON "PlatformRolePermission"("permissionId");

-- CreateIndex
CREATE INDEX "PlatformRoleAssignment_userId_revokedAt_idx" ON "PlatformRoleAssignment"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "PlatformRoleAssignment_roleId_revokedAt_idx" ON "PlatformRoleAssignment"("roleId", "revokedAt");

-- CreateIndex
CREATE INDEX "PlatformRoleAssignment_expiresAt_idx" ON "PlatformRoleAssignment"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContentReport_publicId_key" ON "ContentReport"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "ContentReport_dedupeKey_key" ON "ContentReport"("dedupeKey");

-- CreateIndex
CREATE INDEX "ContentReport_status_createdAt_idx" ON "ContentReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContentReport_reporterId_createdAt_idx" ON "ContentReport"("reporterId", "createdAt");

-- CreateIndex
CREATE INDEX "ContentReport_targetType_category_status_idx" ON "ContentReport"("targetType", "category", "status");

-- CreateIndex
CREATE INDEX "ContentReport_targetUserId_status_idx" ON "ContentReport"("targetUserId", "status");

-- CreateIndex
CREATE INDEX "ContentReport_targetJobId_status_idx" ON "ContentReport"("targetJobId", "status");

-- CreateIndex
CREATE INDEX "ContentReport_targetOrganizationId_status_idx" ON "ContentReport"("targetOrganizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ModerationCase_publicId_key" ON "ModerationCase"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "ModerationCase_dedupeKey_key" ON "ModerationCase"("dedupeKey");

-- CreateIndex
CREATE INDEX "ModerationCase_status_priority_createdAt_idx" ON "ModerationCase"("status", "priority", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationCase_assigneeId_status_idx" ON "ModerationCase"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "ModerationCase_subjectUserId_status_idx" ON "ModerationCase"("subjectUserId", "status");

-- CreateIndex
CREATE INDEX "ModerationCase_organizationId_status_idx" ON "ModerationCase"("organizationId", "status");

-- CreateIndex
CREATE INDEX "ModerationCase_category_status_idx" ON "ModerationCase"("category", "status");

-- CreateIndex
CREATE INDEX "ModerationCaseReport_reportId_idx" ON "ModerationCaseReport"("reportId");

-- CreateIndex
CREATE INDEX "ModerationCaseAssignment_caseId_createdAt_idx" ON "ModerationCaseAssignment"("caseId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationCaseAssignment_assigneeId_createdAt_idx" ON "ModerationCaseAssignment"("assigneeId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationEvidence_caseId_createdAt_idx" ON "ModerationEvidence"("caseId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationEvidence_sourceType_sourceId_idx" ON "ModerationEvidence"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "ModerationNote_caseId_createdAt_idx" ON "ModerationNote"("caseId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationNote_authorId_createdAt_idx" ON "ModerationNote"("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationNoteRevision_noteId_createdAt_idx" ON "ModerationNoteRevision"("noteId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ModerationDecision_idempotencyKey_key" ON "ModerationDecision"("idempotencyKey");

-- CreateIndex
CREATE INDEX "ModerationDecision_caseId_createdAt_idx" ON "ModerationDecision"("caseId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationDecision_status_createdAt_idx" ON "ModerationDecision"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EnforcementAction_idempotencyKey_key" ON "EnforcementAction"("idempotencyKey");

-- CreateIndex
CREATE INDEX "EnforcementAction_status_expiresAt_idx" ON "EnforcementAction"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "EnforcementAction_targetUserId_status_kind_idx" ON "EnforcementAction"("targetUserId", "status", "kind");

-- CreateIndex
CREATE INDEX "EnforcementAction_targetOrganizationId_status_idx" ON "EnforcementAction"("targetOrganizationId", "status");

-- CreateIndex
CREATE INDEX "EnforcementAction_caseId_createdAt_idx" ON "EnforcementAction"("caseId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ModerationAppeal_publicId_key" ON "ModerationAppeal"("publicId");

-- CreateIndex
CREATE INDEX "ModerationAppeal_status_createdAt_idx" ON "ModerationAppeal"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationAppeal_appellantId_createdAt_idx" ON "ModerationAppeal"("appellantId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationAppeal_assigneeId_status_idx" ON "ModerationAppeal"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "ModerationAppeal_enforcementId_idx" ON "ModerationAppeal"("enforcementId");

-- CreateIndex
CREATE UNIQUE INDEX "SecurityIncident_publicId_key" ON "SecurityIncident"("publicId");

-- CreateIndex
CREATE INDEX "SecurityIncident_status_severity_createdAt_idx" ON "SecurityIncident"("status", "severity", "createdAt");

-- CreateIndex
CREATE INDEX "SecurityIncident_ownerId_status_idx" ON "SecurityIncident"("ownerId", "status");

-- CreateIndex
CREATE INDEX "SecurityIncidentUpdate_incidentId_createdAt_idx" ON "SecurityIncidentUpdate"("incidentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminAuditLog_hash_key" ON "AdminAuditLog"("hash");

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditLog_actorId_createdAt_idx" ON "AdminAuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditLog_action_createdAt_idx" ON "AdminAuditLog"("action", "createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditLog_targetType_targetId_createdAt_idx" ON "AdminAuditLog"("targetType", "targetId", "createdAt");

-- CreateIndex
CREATE INDEX "PlatformSettingHistory_key_createdAt_idx" ON "PlatformSettingHistory"("key", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "FeatureFlag_key_key" ON "FeatureFlag"("key");

-- CreateIndex
CREATE INDEX "FeatureFlagHistory_flagId_createdAt_idx" ON "FeatureFlagHistory"("flagId", "createdAt");

-- CreateIndex
CREATE INDEX "PlatformAnnouncement_status_publishAt_idx" ON "PlatformAnnouncement"("status", "publishAt");

-- CreateIndex
CREATE INDEX "PlatformAnnouncement_audience_status_idx" ON "PlatformAnnouncement"("audience", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HighRiskApproval_idempotencyKey_key" ON "HighRiskApproval"("idempotencyKey");

-- CreateIndex
CREATE INDEX "HighRiskApproval_status_expiresAt_idx" ON "HighRiskApproval"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "HighRiskApproval_requestedById_createdAt_idx" ON "HighRiskApproval"("requestedById", "createdAt");

-- CreateIndex
CREATE INDEX "HighRiskApproval_kind_status_idx" ON "HighRiskApproval"("kind", "status");

-- CreateIndex
CREATE INDEX "AdminExportRequest_status_expiresAt_idx" ON "AdminExportRequest"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "AdminExportRequest_requestedById_createdAt_idx" ON "AdminExportRequest"("requestedById", "createdAt");

-- CreateIndex
CREATE INDEX "OperationsJobRun_jobKey_createdAt_idx" ON "OperationsJobRun"("jobKey", "createdAt");

-- CreateIndex
CREATE INDEX "OperationsJobRun_status_createdAt_idx" ON "OperationsJobRun"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicket_publicId_key" ON "SupportTicket"("publicId");

-- CreateIndex
CREATE INDEX "SupportTicket_status_priority_createdAt_idx" ON "SupportTicket"("status", "priority", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicket_requesterId_createdAt_idx" ON "SupportTicket"("requesterId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicket_assigneeId_status_idx" ON "SupportTicket"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "SupportTicketMessage_ticketId_createdAt_idx" ON "SupportTicketMessage"("ticketId", "createdAt");

-- AddForeignKey
ALTER TABLE "PlatformRolePermission" ADD CONSTRAINT "PlatformRolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "PlatformRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformRolePermission" ADD CONSTRAINT "PlatformRolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "PlatformPermission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformRoleAssignment" ADD CONSTRAINT "PlatformRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformRoleAssignment" ADD CONSTRAINT "PlatformRoleAssignment_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "PlatformRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformRoleAssignment" ADD CONSTRAINT "PlatformRoleAssignment_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetOrganizationId_fkey" FOREIGN KEY ("targetOrganizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetJobId_fkey" FOREIGN KEY ("targetJobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetPortfolioId_fkey" FOREIGN KEY ("targetPortfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetResourceId_fkey" FOREIGN KEY ("targetResourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetProjectId_fkey" FOREIGN KEY ("targetProjectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_subjectUserId_fkey" FOREIGN KEY ("subjectUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCaseReport" ADD CONSTRAINT "ModerationCaseReport_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCaseReport" ADD CONSTRAINT "ModerationCaseReport_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ContentReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationCaseAssignment" ADD CONSTRAINT "ModerationCaseAssignment_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationEvidence" ADD CONSTRAINT "ModerationEvidence_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationNote" ADD CONSTRAINT "ModerationNote_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationNote" ADD CONSTRAINT "ModerationNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationNoteRevision" ADD CONSTRAINT "ModerationNoteRevision_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "ModerationNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationDecision" ADD CONSTRAINT "ModerationDecision_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationDecision" ADD CONSTRAINT "ModerationDecision_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_decisionId_fkey" FOREIGN KEY ("decisionId") REFERENCES "ModerationDecision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetOrganizationId_fkey" FOREIGN KEY ("targetOrganizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetJobId_fkey" FOREIGN KEY ("targetJobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetPortfolioId_fkey" FOREIGN KEY ("targetPortfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetResourceId_fkey" FOREIGN KEY ("targetResourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_targetProjectId_fkey" FOREIGN KEY ("targetProjectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_enforcementId_fkey" FOREIGN KEY ("enforcementId") REFERENCES "EnforcementAction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_decisionId_fkey" FOREIGN KEY ("decisionId") REFERENCES "ModerationDecision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ModerationCase"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_appellantId_fkey" FOREIGN KEY ("appellantId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityIncident" ADD CONSTRAINT "SecurityIncident_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityIncidentUpdate" ADD CONSTRAINT "SecurityIncidentUpdate_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "SecurityIncident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeatureFlagHistory" ADD CONSTRAINT "FeatureFlagHistory_flagId_fkey" FOREIGN KEY ("flagId") REFERENCES "FeatureFlag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HighRiskApproval" ADD CONSTRAINT "HighRiskApproval_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminExportRequest" ADD CONSTRAINT "AdminExportRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminExportRequest" ADD CONSTRAINT "AdminExportRequest_approvalId_fkey" FOREIGN KEY ("approvalId") REFERENCES "HighRiskApproval"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketMessage" ADD CONSTRAINT "SupportTicketMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicketMessage" ADD CONSTRAINT "SupportTicketMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- B10 constraints: string-enum CHECKs, exactly-one-target, partial uniques,
-- append-only audit. Additive only; ordinary history is never destroyed.
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_target_check" CHECK (
  (CASE WHEN "targetUserId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetOrganizationId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetJobId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetPortfolioId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetResourceId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetProjectId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetMessageId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetTopicId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetSubmissionId" IS NOT NULL THEN 1 ELSE 0 END) = 1);
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_status_check" CHECK ("status" IN ('open','triaged','linked','dismissed','actioned'));
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_priority_check" CHECK ("priority" IN ('low','normal','high','critical'));
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_status_check" CHECK ("status" IN ('OPEN','ASSIGNED','INVESTIGATING','ESCALATED','RESOLVED','APPEALED','CLOSED'));
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_priority_check" CHECK ("priority" IN ('low','normal','high','critical'));
ALTER TABLE "ModerationDecision" ADD CONSTRAINT "ModerationDecision_status_check" CHECK ("status" IN ('recorded','pending_approval','approved','rejected','executed','superseded'));
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_status_check" CHECK ("status" IN ('active','expired','reversed','restored'));
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_window_check" CHECK ("expiresAt" IS NULL OR "expiresAt" > "startsAt");
ALTER TABLE "ModerationAppeal" ADD CONSTRAINT "ModerationAppeal_status_check" CHECK ("status" IN ('submitted','assigned','investigating','upheld','modified','reversed','withdrawn'));
ALTER TABLE "SecurityIncident" ADD CONSTRAINT "SecurityIncident_status_check" CHECK ("status" IN ('open','contained','monitoring','resolved','closed'));
ALTER TABLE "SecurityIncident" ADD CONSTRAINT "SecurityIncident_severity_check" CHECK ("severity" IN ('SEV-1','SEV-2','SEV-3','SEV-4'));
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_outcome_check" CHECK ("outcome" IN ('success','denied','failed'));
ALTER TABLE "FeatureFlag" ADD CONSTRAINT "FeatureFlag_rollout_check" CHECK ("rolloutPercent" BETWEEN 0 AND 100);
ALTER TABLE "PlatformAnnouncement" ADD CONSTRAINT "PlatformAnnouncement_status_check" CHECK ("status" IN ('draft','scheduled','published','archived','expired'));
ALTER TABLE "HighRiskApproval" ADD CONSTRAINT "HighRiskApproval_status_check" CHECK ("status" IN ('pending','approved','rejected','cancelled','expired','executed','failed'));
ALTER TABLE "AdminExportRequest" ADD CONSTRAINT "AdminExportRequest_status_check" CHECK ("status" IN ('pending_approval','approved','processing','ready','failed','expired'));
ALTER TABLE "OperationsJobRun" ADD CONSTRAINT "OperationsJobRun_status_check" CHECK ("status" IN ('running','completed','failed'));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_status_check" CHECK ("status" IN ('open','pending','resolved','closed'));
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_priority_check" CHECK ("priority" IN ('low','normal','high','critical'));

-- One ACTIVE platform role assignment per (user, role); revoked rows remain.
CREATE UNIQUE INDEX "PlatformRoleAssignment_active_unique"
  ON "PlatformRoleAssignment" ("userId", "roleId") WHERE "revokedAt" IS NULL;
-- One ACTIVE appeal per (appellant, enforcement).
CREATE UNIQUE INDEX "ModerationAppeal_active_unique"
  ON "ModerationAppeal" ("appellantId", "enforcementId")
  WHERE "enforcementId" IS NOT NULL AND "status" IN ('submitted','assigned','investigating');
-- Queue/list performance.
CREATE INDEX "ModerationCase_queue_idx" ON "ModerationCase" ("status", "priority", "createdAt" DESC);
CREATE INDEX "AdminAuditLog_created_idx" ON "AdminAuditLog" ("createdAt" DESC);
CREATE INDEX "EnforcementAction_expiry_idx" ON "EnforcementAction" ("expiresAt") WHERE "status" = 'active';

-- Append-only admin audit (ordinary app roles cannot rewrite history).
CREATE OR REPLACE FUNCTION b10_admin_audit_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AdminAuditLog is append-only';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "AdminAuditLog_append_only" BEFORE UPDATE OR DELETE ON "AdminAuditLog"
  FOR EACH ROW EXECUTE FUNCTION b10_admin_audit_append_only();
