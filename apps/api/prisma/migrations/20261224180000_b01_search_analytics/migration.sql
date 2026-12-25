-- CreateTable
CREATE TABLE "SearchHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "normalizedQuery" TEXT NOT NULL,
    "filters" JSONB,
    "resultCount" INTEGER,
    "searchCount" INTEGER NOT NULL DEFAULT 1,
    "lastSearchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchEventDaily" (
    "id" TEXT NOT NULL,
    "normalizedQuery" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "searchCount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchEventDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "title" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "durationSeconds" INTEGER,
    "durationKind" TEXT NOT NULL DEFAULT 'unavailable',
    "metadata" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "metricType" TEXT NOT NULL DEFAULT 'lessons',
    "targetValue" DOUBLE PRECISION NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "targetDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserAchievement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserAchievement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SearchHistory_userId_lastSearchedAt_idx" ON "SearchHistory"("userId", "lastSearchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SearchHistory_userId_normalizedQuery_key" ON "SearchHistory"("userId", "normalizedQuery");

-- CreateIndex
CREATE INDEX "SearchEventDaily_day_searchCount_idx" ON "SearchEventDaily"("day", "searchCount");

-- CreateIndex
CREATE UNIQUE INDEX "SearchEventDaily_normalizedQuery_day_key" ON "SearchEventDaily"("normalizedQuery", "day");

-- CreateIndex
CREATE INDEX "LearningActivity_userId_occurredAt_idx" ON "LearningActivity"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "LearningActivity_userId_type_occurredAt_idx" ON "LearningActivity"("userId", "type", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "LearningActivity_userId_idempotencyKey_key" ON "LearningActivity"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "LearningGoal_userId_status_idx" ON "LearningGoal"("userId", "status");

-- CreateIndex
CREATE INDEX "UserAchievement_userId_earnedAt_idx" ON "UserAchievement"("userId", "earnedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserAchievement_userId_code_key" ON "UserAchievement"("userId", "code");

-- CreateIndex
CREATE INDEX "ContributionTask_status_idx" ON "ContributionTask"("status");

-- CreateIndex
CREATE INDEX "LearningPath_status_idx" ON "LearningPath"("status");

-- CreateIndex
CREATE INDEX "Topic_status_idx" ON "Topic"("status");

-- AddForeignKey
ALTER TABLE "SearchHistory" ADD CONSTRAINT "SearchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningActivity" ADD CONSTRAINT "LearningActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningGoal" ADD CONSTRAINT "LearningGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B01 full-text search: weighted generated tsvector columns + GIN indexes.
-- Weights: A=title, B=keywords (slug/module/tags/skills/notebook), C=description.
-- Generated columns stay in sync automatically; no app-side index maintenance.
-- pg_trgm: justified for prefix/typo-tolerant title matching in suggestions
-- and as a low-weight ranking signal when FTS stems miss (e.g. "closurs").
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- array_to_string is only STABLE, so generated columns cannot call it
-- directly. For text[] it is deterministic; this immutable wrapper is the
-- standard workaround and is used only inside the expressions below.
CREATE OR REPLACE FUNCTION public.aptiverse_join_text(text[])
  RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE
  AS $$ SELECT coalesce(array_to_string($1, ' '), '') $$;

ALTER TABLE "LearningPath" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("slug",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("description",'')), 'C')
  ) STORED;
ALTER TABLE "Topic" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("module",'') || ' ' || coalesce("slug",'')), 'B')
  ) STORED;
ALTER TABLE "Resource" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', public.aptiverse_join_text("tags") || ' ' || coalesce("source",'') || ' ' || coalesce("type",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("description",'')), 'C')
  ) STORED;
ALTER TABLE "ContributionTask" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', public.aptiverse_join_text("skills") || ' ' || coalesce("id",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("description",'')), 'C')
  ) STORED;
-- Notes are private: this vector is only ever queried with owner scoping.
ALTER TABLE "Note" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', public.aptiverse_join_text("tags") || ' ' || coalesce("notebook",'')), 'B')
  ) STORED;

CREATE INDEX "LearningPath_searchVector_idx" ON "LearningPath" USING GIN ("searchVector");
CREATE INDEX "Topic_searchVector_idx" ON "Topic" USING GIN ("searchVector");
CREATE INDEX "Resource_searchVector_idx" ON "Resource" USING GIN ("searchVector");
CREATE INDEX "ContributionTask_searchVector_idx" ON "ContributionTask" USING GIN ("searchVector");
CREATE INDEX "Note_searchVector_idx" ON "Note" USING GIN ("searchVector");

CREATE INDEX "LearningPath_title_trgm_idx" ON "LearningPath" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "Topic_title_trgm_idx" ON "Topic" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "Resource_title_trgm_idx" ON "Resource" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "ContributionTask_title_trgm_idx" ON "ContributionTask" USING GIN ("title" gin_trgm_ops);

-- Domain guards (free-string columns validated in API + DB backstop).
ALTER TABLE "LearningActivity" ADD CONSTRAINT "LearningActivity_durationKind_check"
  CHECK ("durationKind" IN ('measured','estimated','unavailable'));
ALTER TABLE "LearningActivity" ADD CONSTRAINT "LearningActivity_durationSeconds_check"
  CHECK ("durationSeconds" IS NULL OR "durationSeconds" >= 0);
ALTER TABLE "LearningGoal" ADD CONSTRAINT "LearningGoal_metricType_check"
  CHECK ("metricType" IN ('lessons','activities','quizzes','contributions','learning_time'));
ALTER TABLE "LearningGoal" ADD CONSTRAINT "LearningGoal_status_check"
  CHECK ("status" IN ('active','completed','archived'));
ALTER TABLE "LearningGoal" ADD CONSTRAINT "LearningGoal_targetValue_check"
  CHECK ("targetValue" > 0);
ALTER TABLE "SearchEventDaily" ADD CONSTRAINT "SearchEventDaily_searchCount_check"
  CHECK ("searchCount" > 0);
