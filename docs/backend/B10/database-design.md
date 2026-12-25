# Database Design

27 new models (148 → 175): PlatformRole, PlatformPermission,
PlatformRolePermission, PlatformRoleAssignment, ContentReport,
ModerationCase, ModerationCaseReport, ModerationCaseAssignment,
ModerationEvidence, ModerationNote, ModerationNoteRevision,
ModerationDecision, EnforcementAction, ModerationAppeal,
SecurityIncident, SecurityIncidentUpdate, AdminAuditLog,
PlatformSetting, PlatformSettingHistory, FeatureFlag, FeatureFlagHistory,
PlatformAnnouncement, HighRiskApproval, AdminExportRequest,
OperationsJobRun, SupportTicket, SupportTicketMessage.
Explicit nullable FKs per target (no polymorphic columns);
ContentReport exactly-one-target CHECK; partial uniques for active role
assignment and active appeal per appellant+enforcement; dedupe keys;
queue/audit/expiry indexes; status/priority/severity CHECKs; UTC
timestamps; restricted retention fields. Migration
`20261225000000_b10_admin_moderation_operations` (877 lines) adds CHECKs,
partial uniques, indexes and the append-only audit trigger.
