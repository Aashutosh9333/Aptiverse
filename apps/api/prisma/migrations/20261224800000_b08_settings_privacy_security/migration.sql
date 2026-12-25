-- B08 Settings / Preferences / Privacy / Security: additive only
-- (11 new tables + User.twoFactorEnabled for the Better Auth two-factor
-- plugin). No existing data is rewritten. Defaults backfill below is
-- idempotent (ON CONFLICT DO NOTHING) and never overwrites a choice.
-- Migration-owned extras: CHECK constraints (Prisma does not model them;
-- future diffs must strip their drops, B01-B07 pattern).

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "TwoFactor" (
    "id" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),

    CONSTRAINT "TwoFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "userId" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'SYSTEM',
    "density" TEXT NOT NULL DEFAULT 'comfortable',
    "sidebar" TEXT NOT NULL DEFAULT 'remember',
    "reduceMotion" BOOLEAN NOT NULL DEFAULT false,
    "language" TEXT NOT NULL DEFAULT 'en',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD MMM YYYY',
    "timeFormat" TEXT NOT NULL DEFAULT '12h',
    "weekStartsOn" TEXT NOT NULL DEFAULT 'monday',
    "fontScale" INTEGER NOT NULL DEFAULT 100,
    "highContrast" BOOLEAN NOT NULL DEFAULT false,
    "focusHighlight" BOOLEAN NOT NULL DEFAULT true,
    "screenReaderHints" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "PrivacyPreference" (
    "userId" TEXT NOT NULL,
    "activityVisibility" TEXT NOT NULL DEFAULT 'private',
    "learningVisibility" TEXT NOT NULL DEFAULT 'private',
    "locationVisible" BOOLEAN NOT NULL DEFAULT false,
    "searchDiscoverable" BOOLEAN NOT NULL DEFAULT true,
    "recruiterDiscoverable" BOOLEAN NOT NULL DEFAULT false,
    "evidenceDefaultVisibility" TEXT NOT NULL DEFAULT 'private',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrivacyPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "inApp" BOOLEAN NOT NULL DEFAULT true,
    "email" BOOLEAN NOT NULL DEFAULT false,
    "push" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationSchedule" (
    "userId" TEXT NOT NULL,
    "quietEnabled" BOOLEAN NOT NULL DEFAULT false,
    "quietStart" TEXT NOT NULL DEFAULT '22:00',
    "quietEnd" TEXT NOT NULL DEFAULT '07:00',
    "digest" TEXT NOT NULL DEFAULT 'off',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationSchedule_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "DeveloperPreference" (
    "userId" TEXT NOT NULL,
    "editorTheme" TEXT NOT NULL DEFAULT 'system',
    "fontSize" INTEGER NOT NULL DEFAULT 14,
    "tabSize" INTEGER NOT NULL DEFAULT 2,
    "wordWrap" BOOLEAN NOT NULL DEFAULT true,
    "minimap" BOOLEAN NOT NULL DEFAULT false,
    "lineNumbers" BOOLEAN NOT NULL DEFAULT true,
    "defaultLanguage" TEXT NOT NULL DEFAULT 'javascript',
    "keyboardMode" TEXT NOT NULL DEFAULT 'standard',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeveloperPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "LearningPreference" (
    "userId" TEXT NOT NULL,
    "dailyGoalMinutes" INTEGER NOT NULL DEFAULT 60,
    "weeklyGoalHours" INTEGER NOT NULL DEFAULT 10,
    "difficulty" TEXT NOT NULL DEFAULT 'adaptive',
    "focusPathSlug" TEXT,
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "reminderTime" TEXT NOT NULL DEFAULT '19:00',
    "streakProtection" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CareerPreference" (
    "userId" TEXT NOT NULL,
    "openToOpportunities" BOOLEAN NOT NULL DEFAULT false,
    "desiredRoles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "workModes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "locations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "salaryVisible" BOOLEAN NOT NULL DEFAULT false,
    "jobAlertsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "SecurityEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "ipMasked" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataExportRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'json',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sections" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "storageKey" TEXT,
    "sizeBytes" INTEGER,
    "errorCode" TEXT,
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataExportRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountLifecycle" (
    "userId" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'active',
    "deactivatedAt" TIMESTAMP(3),
    "deletionRequestedAt" TIMESTAMP(3),
    "deletionScheduledAt" TIMESTAMP(3),
    "deletionCancelledAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),
    "reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountLifecycle_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "TwoFactor_secret_idx" ON "TwoFactor"("secret");

-- CreateIndex
CREATE INDEX "TwoFactor_userId_idx" ON "TwoFactor"("userId");

-- CreateIndex
CREATE INDEX "NotificationPreference_userId_idx" ON "NotificationPreference"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_category_key" ON "NotificationPreference"("userId", "category");

-- CreateIndex
CREATE INDEX "SecurityEvent_userId_createdAt_idx" ON "SecurityEvent"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SecurityEvent_userId_type_createdAt_idx" ON "SecurityEvent"("userId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "DataExportRequest_userId_createdAt_idx" ON "DataExportRequest"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DataExportRequest_status_expiresAt_idx" ON "DataExportRequest"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "AccountLifecycle_state_deletionScheduledAt_idx" ON "AccountLifecycle"("state", "deletionScheduledAt");

-- AddForeignKey
ALTER TABLE "TwoFactor" ADD CONSTRAINT "TwoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyPreference" ADD CONSTRAINT "PrivacyPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationSchedule" ADD CONSTRAINT "NotificationSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeveloperPreference" ADD CONSTRAINT "DeveloperPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningPreference" ADD CONSTRAINT "LearningPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPreference" ADD CONSTRAINT "CareerPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityEvent" ADD CONSTRAINT "SecurityEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataExportRequest" ADD CONSTRAINT "DataExportRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountLifecycle" ADD CONSTRAINT "AccountLifecycle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CHECK constraints (enum/range guards; Zod validates first)
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_theme_check" CHECK ("theme" IN ('SYSTEM','LIGHT','DARK'));
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_density_check" CHECK ("density" IN ('comfortable','compact'));
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_sidebar_check" CHECK ("sidebar" IN ('expanded','collapsed','remember'));
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_timeFormat_check" CHECK ("timeFormat" IN ('12h','24h'));
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_week_check" CHECK ("weekStartsOn" IN ('monday','sunday','saturday'));
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_fontScale_check" CHECK ("fontScale" BETWEEN 80 AND 150);
ALTER TABLE "PrivacyPreference" ADD CONSTRAINT "PrivacyPreference_visibility_check" CHECK ("activityVisibility" IN ('public','members','private') AND "learningVisibility" IN ('public','members','private') AND "evidenceDefaultVisibility" IN ('public','members','private'));
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_category_check" CHECK ("category" IN ('learning','reviews','career','messages','community','product','security'));
ALTER TABLE "NotificationSchedule" ADD CONSTRAINT "NotificationSchedule_digest_check" CHECK ("digest" IN ('off','daily','weekly'));
ALTER TABLE "NotificationSchedule" ADD CONSTRAINT "NotificationSchedule_quiet_check" CHECK ("quietStart" ~ '^[0-2][0-9]:[0-5][0-9]$' AND "quietEnd" ~ '^[0-2][0-9]:[0-5][0-9]$' AND "quietStart" <> "quietEnd");
ALTER TABLE "DeveloperPreference" ADD CONSTRAINT "DeveloperPreference_check" CHECK ("editorTheme" IN ('system','light','dark') AND "keyboardMode" IN ('standard','vim') AND "fontSize" BETWEEN 10 AND 24 AND "tabSize" IN (2,4,8));
ALTER TABLE "LearningPreference" ADD CONSTRAINT "LearningPreference_check" CHECK ("difficulty" IN ('adaptive','beginner','intermediate','advanced') AND "dailyGoalMinutes" BETWEEN 5 AND 480 AND "weeklyGoalHours" BETWEEN 1 AND 60 AND "reminderTime" ~ '^[0-2][0-9]:[0-5][0-9]$');
ALTER TABLE "CareerPreference" ADD CONSTRAINT "CareerPreference_salary_check" CHECK (("salaryMin" IS NULL OR "salaryMin" >= 0) AND ("salaryMax" IS NULL OR "salaryMax" >= 0) AND ("salaryMin" IS NULL OR "salaryMax" IS NULL OR "salaryMax" >= "salaryMin"));
ALTER TABLE "DataExportRequest" ADD CONSTRAINT "DataExportRequest_check" CHECK ("format" IN ('json','csv') AND "status" IN ('pending','processing','ready','failed','expired'));
ALTER TABLE "AccountLifecycle" ADD CONSTRAINT "AccountLifecycle_state_check" CHECK ("state" IN ('active','deactivated','deletion_pending','deleted'));

-- Idempotent defaults backfill for existing users (never overwrites).
INSERT INTO "UserPreference" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "PrivacyPreference" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "NotificationSchedule" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "DeveloperPreference" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "LearningPreference" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "CareerPreference" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "AccountLifecycle" ("userId","updatedAt") SELECT "id", CURRENT_TIMESTAMP FROM "User" ON CONFLICT ("userId") DO NOTHING;
INSERT INTO "NotificationPreference" ("id","userId","category","inApp","email","push","updatedAt")
SELECT gen_random_uuid()::text, u."id", c.category, true, c.email_default, false, CURRENT_TIMESTAMP
FROM "User" u CROSS JOIN (VALUES
  ('learning', false), ('reviews', true), ('career', true), ('messages', false),
  ('community', false), ('product', false), ('security', true)
) AS c(category, email_default)
ON CONFLICT ("userId","category") DO NOTHING;
