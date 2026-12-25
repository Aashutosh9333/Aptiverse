# B08 Database Design (115 → 126 models)
Additive migration `20261224800000_b08_settings_privacy_security`:
`TwoFactor` (official Better Auth plugin table) + `User.twoFactorEnabled`;
`UserPreference`, `PrivacyPreference`, `NotificationPreference`
(unique user+category), `NotificationSchedule`, `DeveloperPreference`,
`LearningPreference`, `CareerPreference`, `SecurityEvent` (append-only,
masked IP, metadata allowlist), `DataExportRequest` (private storageKey,
never serialized), `AccountLifecycle`. String enums + DB CHECK constraints
(B01-B07 convention), FK cascade to User for personal rows, indexes on
userId/status/createdAt for events/exports/lifecycle due-scan. All
timestamps UTC; localization is render-only. Backfill: idempotent
`INSERT ... ON CONFLICT DO NOTHING` for existing users + notification
category rows; never overwrites user choices or visibility. Secrets live
only in Better Auth tables (Account.password hash, TwoFactor secret/backup
codes, Session token) and are never selected into DTOs/exports.
