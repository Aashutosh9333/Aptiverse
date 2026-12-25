-- B13 Research / Papers (P13): additive, non-destructive.
-- 17 new tables (canonical ResearchPaper + private per-user workspace)
-- + DiscussionThread.researchPaperId (B12 reuse) + ContentReport
-- research-paper target (B10 reuse). Institution/department/cohort
-- collection scopes wire B14 research to B13 collections.
-- Generated from `prisma migrate diff` with migration-owned FTS/trgm
-- index drops and searchVector default drops filtered out (B12 pattern:
-- those objects are intentionally absent from schema.prisma).

-- AlterTable
ALTER TABLE "ContentReport" ADD COLUMN     "targetResearchPaperId" TEXT;

-- AlterTable
ALTER TABLE "DiscussionThread" ADD COLUMN     "researchPaperId" TEXT;

-- CreateTable
CREATE TABLE "ResearchPaper" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT NOT NULL DEFAULT '',
    "year" INTEGER,
    "publishedDate" TIMESTAMP(3),
    "venue" TEXT,
    "publisher" TEXT,
    "volume" TEXT,
    "issue" TEXT,
    "pages" TEXT,
    "type" TEXT NOT NULL DEFAULT 'other',
    "language" TEXT,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "citationCount" INTEGER,
    "citationSource" TEXT,
    "citationRetrievedAt" TIMESTAMP(3),
    "oaStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "license" TEXT,
    "sourceProvider" TEXT NOT NULL DEFAULT 'manual',
    "sourceUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'published',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "searchText" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "ResearchPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchAuthor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "orcid" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchAuthor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchPaperAuthor" (
    "paperId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "ResearchPaperAuthor_pkey" PRIMARY KEY ("paperId","authorId")
);

-- CreateTable
CREATE TABLE "ResearchIdentifier" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchIdentifier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchAccessLocation" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'LANDING',
    "license" TEXT,
    "isOpenAccess" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchAccessLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchDocument" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "storageReference" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
    "fileSize" INTEGER NOT NULL,
    "checksum" TEXT NOT NULL,
    "pageCount" INTEGER,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchCollection" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'PERSONAL',
    "organizationId" TEXT,
    "departmentId" TEXT,
    "cohortId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "visibility" TEXT NOT NULL DEFAULT 'PRIVATE',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchCollectionItem" (
    "collectionId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchCollectionItem_pkey" PRIMARY KEY ("collectionId","paperId")
);

-- CreateTable
CREATE TABLE "UserPaper" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TO_READ',
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastPage" INTEGER,
    "lastPosition" JSONB,
    "openedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchAnnotation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "documentId" TEXT,
    "documentVersion" INTEGER,
    "page" INTEGER NOT NULL DEFAULT 1,
    "kind" TEXT NOT NULL DEFAULT 'HIGHLIGHT',
    "color" TEXT NOT NULL DEFAULT 'yellow',
    "selectedText" TEXT NOT NULL DEFAULT '',
    "comment" TEXT NOT NULL DEFAULT '',
    "rects" JSONB NOT NULL DEFAULT '[]',
    "textQuote" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchAnnotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchNotebook" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "content" JSONB NOT NULL DEFAULT '{}',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchNotebook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchNotebookRevision" (
    "id" TEXT NOT NULL,
    "notebookId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchNotebookRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchCitation" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "paperId" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "formatted" TEXT NOT NULL,
    "citationKey" TEXT NOT NULL,
    "locator" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchCitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchRelation" (
    "id" TEXT NOT NULL,
    "fromPaperId" TEXT NOT NULL,
    "toPaperId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'RELATED',
    "source" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchRelation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchTopic" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchPaperTopic" (
    "paperId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,

    CONSTRAINT "ResearchPaperTopic_pkey" PRIMARY KEY ("paperId","topicId")
);

-- CreateTable
CREATE TABLE "ResearchTopicFollow" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchTopicFollow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ResearchPaper_status_year_idx" ON "ResearchPaper"("status", "year");

-- CreateIndex
CREATE INDEX "ResearchPaper_status_citationCount_idx" ON "ResearchPaper"("status", "citationCount");

-- CreateIndex
CREATE INDEX "ResearchPaper_sourceProvider_idx" ON "ResearchPaper"("sourceProvider");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchAuthor_orcid_key" ON "ResearchAuthor"("orcid");

-- CreateIndex
CREATE INDEX "ResearchAuthor_normalizedName_idx" ON "ResearchAuthor"("normalizedName");

-- CreateIndex
CREATE INDEX "ResearchPaperAuthor_authorId_idx" ON "ResearchPaperAuthor"("authorId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchPaperAuthor_paperId_position_key" ON "ResearchPaperAuthor"("paperId", "position");

-- CreateIndex
CREATE INDEX "ResearchIdentifier_paperId_idx" ON "ResearchIdentifier"("paperId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchIdentifier_kind_value_key" ON "ResearchIdentifier"("kind", "value");

-- CreateIndex
CREATE INDEX "ResearchAccessLocation_paperId_kind_idx" ON "ResearchAccessLocation"("paperId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchAccessLocation_paperId_url_key" ON "ResearchAccessLocation"("paperId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchDocument_storageReference_key" ON "ResearchDocument"("storageReference");

-- CreateIndex
CREATE INDEX "ResearchDocument_ownerId_paperId_idx" ON "ResearchDocument"("ownerId", "paperId");

-- CreateIndex
CREATE INDEX "ResearchDocument_paperId_idx" ON "ResearchDocument"("paperId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchDocument_ownerId_paperId_version_key" ON "ResearchDocument"("ownerId", "paperId", "version");

-- CreateIndex
CREATE INDEX "ResearchCollection_ownerId_updatedAt_idx" ON "ResearchCollection"("ownerId", "updatedAt");

-- CreateIndex
CREATE INDEX "ResearchCollection_organizationId_scope_idx" ON "ResearchCollection"("organizationId", "scope");

-- CreateIndex
CREATE INDEX "ResearchCollection_departmentId_idx" ON "ResearchCollection"("departmentId");

-- CreateIndex
CREATE INDEX "ResearchCollection_cohortId_idx" ON "ResearchCollection"("cohortId");

-- CreateIndex
CREATE INDEX "ResearchCollection_visibility_updatedAt_idx" ON "ResearchCollection"("visibility", "updatedAt");

-- CreateIndex
CREATE INDEX "ResearchCollectionItem_collectionId_position_idx" ON "ResearchCollectionItem"("collectionId", "position");

-- CreateIndex
CREATE INDEX "ResearchCollectionItem_paperId_idx" ON "ResearchCollectionItem"("paperId");

-- CreateIndex
CREATE INDEX "UserPaper_userId_status_updatedAt_idx" ON "UserPaper"("userId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "UserPaper_userId_favorite_idx" ON "UserPaper"("userId", "favorite");

-- CreateIndex
CREATE INDEX "UserPaper_paperId_idx" ON "UserPaper"("paperId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPaper_userId_paperId_key" ON "UserPaper"("userId", "paperId");

-- CreateIndex
CREATE INDEX "ResearchAnnotation_userId_paperId_page_idx" ON "ResearchAnnotation"("userId", "paperId", "page");

-- CreateIndex
CREATE INDEX "ResearchAnnotation_userId_paperId_kind_idx" ON "ResearchAnnotation"("userId", "paperId", "kind");

-- CreateIndex
CREATE INDEX "ResearchNotebook_userId_updatedAt_idx" ON "ResearchNotebook"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchNotebook_userId_paperId_key" ON "ResearchNotebook"("userId", "paperId");

-- CreateIndex
CREATE INDEX "ResearchNotebookRevision_notebookId_createdAt_idx" ON "ResearchNotebookRevision"("notebookId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchNotebookRevision_notebookId_revision_key" ON "ResearchNotebookRevision"("notebookId", "revision");

-- CreateIndex
CREATE INDEX "ResearchCitation_userId_createdAt_idx" ON "ResearchCitation"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ResearchCitation_paperId_idx" ON "ResearchCitation"("paperId");

-- CreateIndex
CREATE INDEX "ResearchRelation_toPaperId_kind_idx" ON "ResearchRelation"("toPaperId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchRelation_fromPaperId_toPaperId_kind_key" ON "ResearchRelation"("fromPaperId", "toPaperId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchTopic_slug_key" ON "ResearchTopic"("slug");

-- CreateIndex
CREATE INDEX "ResearchTopic_name_idx" ON "ResearchTopic"("name");

-- CreateIndex
CREATE INDEX "ResearchPaperTopic_topicId_idx" ON "ResearchPaperTopic"("topicId");

-- CreateIndex
CREATE INDEX "ResearchTopicFollow_topicId_idx" ON "ResearchTopicFollow"("topicId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchTopicFollow_userId_topicId_key" ON "ResearchTopicFollow"("userId", "topicId");

-- CreateIndex
CREATE INDEX "ContentReport_targetResearchPaperId_status_idx" ON "ContentReport"("targetResearchPaperId", "status");

-- CreateIndex
CREATE INDEX "DiscussionThread_researchPaperId_status_lastActivityAt_idx" ON "DiscussionThread"("researchPaperId", "status", "lastActivityAt");

-- AddForeignKey
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_targetResearchPaperId_fkey" FOREIGN KEY ("targetResearchPaperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_researchPaperId_fkey" FOREIGN KEY ("researchPaperId") REFERENCES "ResearchPaper"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchPaperAuthor" ADD CONSTRAINT "ResearchPaperAuthor_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchPaperAuthor" ADD CONSTRAINT "ResearchPaperAuthor_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "ResearchAuthor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchIdentifier" ADD CONSTRAINT "ResearchIdentifier_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchAccessLocation" ADD CONSTRAINT "ResearchAccessLocation_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchDocument" ADD CONSTRAINT "ResearchDocument_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchDocument" ADD CONSTRAINT "ResearchDocument_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollectionItem" ADD CONSTRAINT "ResearchCollectionItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "ResearchCollection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCollectionItem" ADD CONSTRAINT "ResearchCollectionItem_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPaper" ADD CONSTRAINT "UserPaper_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPaper" ADD CONSTRAINT "UserPaper_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchAnnotation" ADD CONSTRAINT "ResearchAnnotation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchAnnotation" ADD CONSTRAINT "ResearchAnnotation_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchAnnotation" ADD CONSTRAINT "ResearchAnnotation_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ResearchDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchNotebook" ADD CONSTRAINT "ResearchNotebook_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchNotebook" ADD CONSTRAINT "ResearchNotebook_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchNotebookRevision" ADD CONSTRAINT "ResearchNotebookRevision_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "ResearchNotebook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCitation" ADD CONSTRAINT "ResearchCitation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchCitation" ADD CONSTRAINT "ResearchCitation_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchRelation" ADD CONSTRAINT "ResearchRelation_fromPaperId_fkey" FOREIGN KEY ("fromPaperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchRelation" ADD CONSTRAINT "ResearchRelation_toPaperId_fkey" FOREIGN KEY ("toPaperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchPaperTopic" ADD CONSTRAINT "ResearchPaperTopic_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ResearchPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchPaperTopic" ADD CONSTRAINT "ResearchPaperTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "ResearchTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchTopicFollow" ADD CONSTRAINT "ResearchTopicFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchTopicFollow" ADD CONSTRAINT "ResearchTopicFollow_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "ResearchTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B13 constraints: string-enum CHECKs + domain invariants.
ALTER TABLE "ResearchPaper" ADD CONSTRAINT "ResearchPaper_oaStatus_check"
  CHECK ("oaStatus" IN ('OPEN_ACCESS','EXTERNAL_ACCESS','PRIVATE_UPLOAD','METADATA_ONLY','RESTRICTED','UNKNOWN'));
ALTER TABLE "ResearchPaper" ADD CONSTRAINT "ResearchPaper_status_check"
  CHECK ("status" IN ('published','restricted'));
ALTER TABLE "ResearchPaper" ADD CONSTRAINT "ResearchPaper_year_check"
  CHECK ("year" IS NULL OR ("year" >= 1000 AND "year" <= 2100));
ALTER TABLE "ResearchPaper" ADD CONSTRAINT "ResearchPaper_citationCount_check"
  CHECK ("citationCount" IS NULL OR "citationCount" >= 0);
ALTER TABLE "ResearchIdentifier" ADD CONSTRAINT "ResearchIdentifier_kind_check"
  CHECK ("kind" IN ('DOI','ARXIV','OPENALEX','SEMANTIC_SCHOLAR','PMID','ISBN','URL'));
ALTER TABLE "ResearchAccessLocation" ADD CONSTRAINT "ResearchAccessLocation_kind_check"
  CHECK ("kind" IN ('LANDING','PDF'));
ALTER TABLE "ResearchDocument" ADD CONSTRAINT "ResearchDocument_size_check"
  CHECK ("fileSize" > 0 AND "version" >= 1);
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_scope_check"
  CHECK ("scope" IN ('PERSONAL','INSTITUTION','DEPARTMENT','COHORT'));
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_visibility_check"
  CHECK ("visibility" IN ('PRIVATE','PUBLIC'));
ALTER TABLE "ResearchCollection" ADD CONSTRAINT "ResearchCollection_scope_refs_check"
  CHECK (
    ("scope" = 'PERSONAL' AND "organizationId" IS NULL AND "departmentId" IS NULL AND "cohortId" IS NULL)
    OR ("scope" = 'INSTITUTION' AND "organizationId" IS NOT NULL AND "departmentId" IS NULL AND "cohortId" IS NULL)
    OR ("scope" = 'DEPARTMENT' AND "organizationId" IS NOT NULL AND "departmentId" IS NOT NULL AND "cohortId" IS NULL)
    OR ("scope" = 'COHORT' AND "organizationId" IS NOT NULL AND "cohortId" IS NOT NULL)
  );
ALTER TABLE "UserPaper" ADD CONSTRAINT "UserPaper_status_check"
  CHECK ("status" IN ('TO_READ','READING','COMPLETED','ARCHIVED'));
ALTER TABLE "UserPaper" ADD CONSTRAINT "UserPaper_lastPage_check"
  CHECK ("lastPage" IS NULL OR "lastPage" >= 1);
ALTER TABLE "ResearchAnnotation" ADD CONSTRAINT "ResearchAnnotation_kind_check"
  CHECK ("kind" IN ('HIGHLIGHT','UNDERLINE','COMMENT','AREA','OBSERVATION'));
ALTER TABLE "ResearchAnnotation" ADD CONSTRAINT "ResearchAnnotation_page_check"
  CHECK ("page" >= 1);
ALTER TABLE "ResearchRelation" ADD CONSTRAINT "ResearchRelation_kind_check"
  CHECK ("kind" IN ('RELATED','CITES'));
ALTER TABLE "ResearchRelation" ADD CONSTRAINT "ResearchRelation_self_check"
  CHECK ("fromPaperId" <> "toPaperId");
ALTER TABLE "ResearchNotebook" ADD CONSTRAINT "ResearchNotebook_revision_check"
  CHECK ("revision" >= 1);

-- B13 full-text search (B01 pattern): weighted generated tsvector + GIN.
-- Only canonical published metadata is indexed; private notes,
-- annotations and documents have no searchVector at all, and every
-- query additionally predicates status='published'.
ALTER TABLE "ResearchPaper" DROP COLUMN "searchVector";
ALTER TABLE "ResearchPaper" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title",'')), 'A') ||
    setweight(to_tsvector('english', coalesce("searchText",'')), 'B') ||
    setweight(to_tsvector('english', coalesce("abstract",'')), 'C')
  ) STORED;
CREATE INDEX "ResearchPaper_searchVector_idx" ON "ResearchPaper" USING GIN ("searchVector");
CREATE INDEX "ResearchPaper_title_trgm_idx" ON "ResearchPaper" USING GIN ("title" gin_trgm_ops);

-- Append-only notebook history (B12 pattern).
CREATE OR REPLACE FUNCTION aptiverse_b13_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'append-only table: % on % is not allowed', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "ResearchNotebookRevision_append_only" BEFORE UPDATE OR DELETE ON "ResearchNotebookRevision"
  FOR EACH ROW EXECUTE FUNCTION aptiverse_b13_append_only();

-- B10 target CHECK predates B12 thread/post and B13 research-paper
-- targets (B12 reports also set targetUserId, masking the gap).
-- Replace it with the full exactly-one-target invariant.
ALTER TABLE "ContentReport" DROP CONSTRAINT "ContentReport_target_check";
ALTER TABLE "ContentReport" ADD CONSTRAINT "ContentReport_target_check" CHECK (
  (CASE WHEN "targetUserId" IS NOT NULL AND "targetThreadId" IS NULL AND "targetPostId" IS NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetOrganizationId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetJobId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetPortfolioId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetResourceId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetProjectId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetMessageId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetTopicId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetSubmissionId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetThreadId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetPostId" IS NOT NULL THEN 1 ELSE 0 END +
   CASE WHEN "targetResearchPaperId" IS NOT NULL THEN 1 ELSE 0 END) = 1);
