# Data Dictionary — APTIVERSE database (69 models)

Source of truth: `apps/api/prisma/schema.prisma`. This file documents every
model and field as of B04 (24 Dec 2026, incl. migrations
`20261224400000_b04_portfolio_profiles`, `20261224300000_b03_review_engine`, `20261224180000_b01_search_analytics` and
`20261224200000_b02_projects_workspace`). Update it in the same change as
any schema edit. Diagram: [er-diagram.md](er-diagram.md).
Conventions: [README.md](README.md).

General rules:
- Primary keys are UUIDs (`@default(uuid())`) unless app-set (human-readable ids:
  `ContributionTask`, `Submission`, `SkillEvidence`) or composite join-row PKs.
- All FKs use `ON UPDATE CASCADE`. Delete behaviour is listed per relation below;
  the pattern is Cascade from parent, except `Submission.reviewerId` (SetNull —
  deleting a reviewer unassigns, never deletes, submissions).
- `createdAt` defaults to `now()`. `updatedAt` is Prisma-maintained (`@updatedAt`)
  where present; B00 added it to LearningPath, Topic, Collection,
  ResourceSubmission, ContributionTask, TaskClaim, SkillEvidence.
- Models without `updatedAt` (append-only/join rows by design): CollectionItem, SavedResource, Enrollment, LessonBookmark, QuizAttempt, SavedTask, SubmissionRevision, ReviewFeedback, Notification.
- Status/role/category fields are free strings (no DB enums); allowed values are
  enforced in API code, so new values need no migration but must be added there.
- `Note.linkedTopicId` and `SkillEvidence.taskId` are plain strings with no FK
  (soft references); deleting the target does not cascade or block.

## User

Identity record managed by Better Auth; `role` gates reviewer/admin features (not user-settable).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `name` | String | — |
| `email` | String | unique |
| `emailVerified` | Boolean | default false |
| `image` | String? | nullable |
| `isAnonymous` | Boolean | default false |
| `role` | String? | nullable |
| `banned` | Boolean | default false |
| `banReason` | String? | nullable |
| `banExpires` | DateTime? | nullable |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

## Session

Better Auth login session (token-based).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `token` | String | unique |
| `userId` | String | FK → User.id |
| `expiresAt` | DateTime | — |
| `ipAddress` | String? | nullable |
| `userAgent` | String? | nullable |
| `impersonatedBy` | String? | nullable |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([userId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**

## Account

Better Auth credential/social account linked to a user; email/password hash lives in `password`. Unique per (`providerId`, `accountId`) since B00.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `accountId` | String | — |
| `providerId` | String | — |
| `accessToken` | String? | nullable |
| `refreshToken` | String? | nullable |
| `idToken` | String? | nullable |
| `accessTokenExpiresAt` | DateTime? | nullable |
| `refreshTokenExpiresAt` | DateTime? | nullable |
| `scope` | String? | nullable |
| `password` | String? | nullable |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([userId])`; `@@unique([providerId, accountId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**

## Verification

Better Auth short-lived verification values (e.g. email OTP).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `identifier` | String | — |
| `value` | String | — |
| `expiresAt` | DateTime | — |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([identifier])`.

## LearningPath

A curriculum track (e.g. JavaScript Mastery).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `slug` | String | unique |
| `title` | String | — |
| `description` | String | — |
| `status` | String | default "draft" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

## Topic

One lesson/unit inside a learning path, ordered by `position`; unique slug per path.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `pathId` | String | FK → LearningPath.id |
| `slug` | String | — |
| `title` | String | — |
| `module` | String | — |
| `position` | Int | default 0 |
| `status` | String | default "draft" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

Table constraints: `@@unique([pathId, slug])`; `@@index([pathId, position])`.

Relations (delete behaviour):
- `pathId` → `LearningPath.id`, onDelete **Cascade**

## TopicProgress

Per-user progress state for a topic; one row per (user, topic).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `topicId` | String | FK → Topic.id |
| `status` | String | default "not-started" |
| `completedAt` | DateTime? | nullable |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@unique([userId, topicId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `topicId` → `Topic.id`, onDelete **Cascade**

## Note

User workspace note (Tiptap JSON in `content`); `revision` is the optimistic-lock counter; soft-delete via `deletedAt`.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `title` | String | — |
| `content` | Json | default "{}" |
| `schemaVersion` | Int | default 1 |
| `revision` | Int | default 1 |
| `notebook` | String? | nullable |
| `tags` | String[] | default [] |
| `linkedTopicId` | String? | nullable |
| `pinned` | Boolean | default false |
| `deletedAt` | DateTime? | nullable |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([userId, updatedAt])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**

## Resource

Curated external learning resource in the library; unique by `url`.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `source` | String | — |
| `title` | String | — |
| `type` | String | — |
| `description` | String | — |
| `level` | String | — |
| `access` | String | — |
| `tags` | String[] | default [] |
| `url` | String | unique |
| `status` | String | default "curated" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([status])`.

## Collection

User-owned named grouping of resources.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `title` | String | — |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

Table constraints: `@@index([userId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**

## CollectionItem

Join row: resource inside a collection (composite PK).

| Field | Type | Constraints |
|---|---|---|
| `collectionId` | String | FK → Collection.id |
| `resourceId` | String | FK → Resource.id |
| `addedAt` | DateTime | default now() |

Table constraints: `@@id([collectionId, resourceId])`.

Relations (delete behaviour):
- `collectionId` → `Collection.id`, onDelete **Cascade**
- `resourceId` → `Resource.id`, onDelete **Cascade**

## SavedResource

Join row: resource saved by a user (composite PK).

| Field | Type | Constraints |
|---|---|---|
| `userId` | String | FK → User.id |
| `resourceId` | String | FK → Resource.id |
| `status` | String | default "saved" |
| `createdAt` | DateTime | default now() |

Table constraints: `@@id([userId, resourceId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `resourceId` → `Resource.id`, onDelete **Cascade**

## Enrollment

Join row: user enrolled in a learning path; unique per (user, path).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `pathId` | String | FK → LearningPath.id |
| `createdAt` | DateTime | default now() |

Table constraints: `@@unique([userId, pathId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `pathId` → `LearningPath.id`, onDelete **Cascade**

## LessonBookmark

Join row: user bookmarked a topic/lesson (composite PK).

| Field | Type | Constraints |
|---|---|---|
| `userId` | String | FK → User.id |
| `topicId` | String | FK → Topic.id |
| `createdAt` | DateTime | default now() |

Table constraints: `@@id([userId, topicId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `topicId` → `Topic.id`, onDelete **Cascade**

## QuizAttempt

One quiz answer attempt by a user on a topic (append-only).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `topicId` | String | FK → Topic.id |
| `answer` | String | — |
| `correct` | Boolean | — |
| `createdAt` | DateTime | default now() |

Table constraints: `@@index([userId, topicId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `topicId` → `Topic.id`, onDelete **Cascade**

## ResourceSubmission

User-suggested resource awaiting moderation (`status` pending → approved/rejected).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `title` | String | — |
| `url` | String | — |
| `status` | String | default "pending" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

Table constraints: `@@index([userId, status])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**

## ContributionTask

Open-source style task users can claim; app-set human-readable `id` (e.g. APT-104).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK |
| `title` | String | — |
| `description` | String | — |
| `level` | Int | default 1 |
| `skills` | String[] | default [] |
| `status` | String | default "available" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

## SavedTask

Join row: task saved/bookmarked by a user (composite PK).

| Field | Type | Constraints |
|---|---|---|
| `userId` | String | FK → User.id |
| `taskId` | String | FK → ContributionTask.id |
| `createdAt` | DateTime | default now() |

Table constraints: `@@id([userId, taskId])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `taskId` → `ContributionTask.id`, onDelete **Cascade**

## TaskClaim

A user claim on a contribution task; unique per (user, task) — the claim-race guard.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `taskId` | String | FK → ContributionTask.id |
| `status` | String | default "active" |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

Table constraints: `@@unique([userId, taskId])`; `@@index([status])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**
- `taskId` → `ContributionTask.id`, onDelete **Cascade**

## Submission

Contributor submission for a task; app-set human-readable `id`; optional `reviewerId`.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK |
| `taskId` | String | FK → ContributionTask.id |
| `contributorId` | String | FK → User.id |
| `reviewerId` | String? | FK → User.id; nullable |
| `status` | String | default "claimed" |
| `criteria` | Boolean[] | default [] |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | @updatedAt (Prisma-maintained) |

Table constraints: `@@index([contributorId, status])`; `@@index([reviewerId, status])`; `@@index([status, createdAt])`.

Relations (delete behaviour):
- `taskId` → `ContributionTask.id`, onDelete **Cascade**
- `contributorId` → `User.id`, onDelete **Cascade**
- `reviewerId` → `User.id`, onDelete **SetNull**

## SubmissionRevision

One numbered revision of a submission (PR link + summary); unique per (submission, n).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `submissionId` | String | FK → Submission.id |
| `n` | Int | — |
| `prUrl` | String | — |
| `summary` | String | — |
| `artifacts` | String | default "" |
| `acSelf` | Int | default 0 |
| `createdAt` | DateTime | default now() |

Table constraints: `@@unique([submissionId, n])`.

Relations (delete behaviour):
- `submissionId` → `Submission.id`, onDelete **Cascade**

## ReviewFeedback

Reviewer feedback item on a submission; `authorId` FK to the reviewing user since B00.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `submissionId` | String | FK → Submission.id |
| `authorId` | String | FK → User.id |
| `category` | String | default "Technical" |
| `text` | String | — |
| `response` | String? | nullable |
| `resolved` | Boolean | default false |
| `createdAt` | DateTime | default now() |

Table constraints: `@@index([submissionId])`; `@@index([authorId])`.

Relations (delete behaviour):
- `submissionId` → `Submission.id`, onDelete **Cascade**
- `authorId` → `User.id`, onDelete **Cascade**

## SkillEvidence

Verified-skill evidence for an accepted submission (1:1 via unique `submissionId`); app-set `id`; `taskId` is a denormalised plain string, no FK.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK |
| `submissionId` | String | FK → Submission.id; unique |
| `taskId` | String | — |
| `revision` | Int | — |
| `reviewerName` | String | — |
| `criteriaPassed` | Int | — |
| `visibility` | String | default "Private" |
| `shareRevoked` | Boolean | default false |
| `inPortfolio` | Boolean | default false |
| `createdAt` | DateTime | default now() |
| `updatedAt` | DateTime | default now(); @updatedAt (Prisma-maintained) |

Table constraints: `@@index([taskId])`.

Relations (delete behaviour):
- `submissionId` → `Submission.id`, onDelete **Cascade**

## Notification

In-app notification for a user.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK; default uuid() |
| `userId` | String | FK → User.id |
| `text` | String | — |
| `href` | String | default "/home" |
| `read` | Boolean | default false |
| `createdAt` | DateTime | default now() |

Table constraints: `@@index([userId, read])`.

Relations (delete behaviour):
- `userId` → `User.id`, onDelete **Cascade**


## B01 additions (migration `20261224180000_b01_search_analytics`)

### SearchHistory
Private per-user search history; one row per (user, normalized query).

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK uuid |
| `userId` | String | FK User, Cascade |
| `query` / `normalizedQuery` | String | display / lowercased-collapsed; unique together with userId |
| `filters` | Json? | filters used, optional |
| `resultCount` | Int? | nullable |
| `searchCount` | Int | default 1, incremented on repeat |
| `lastSearchedAt` / `createdAt` / `updatedAt` | DateTime | UTC; index (userId, lastSearchedAt) |

### SearchEventDaily
Anonymous trending aggregate — deliberately **no userId**.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK uuid |
| `normalizedQuery` + `day` | String + Date | unique pair; index (day, searchCount) |
| `query` | String | latest display form |
| `searchCount` | Int | CHECK > 0 |

### LearningActivity
Server-generated verified-operation record; written transactionally.

| Field | Type | Constraints |
|---|---|---|
| `id` | String | PK uuid |
| `userId` | String | FK User, Cascade; indexes (userId, occurredAt), (userId, type, occurredAt) |
| `type` | String | course_enrolled/lesson_completed/quiz_attempted/resource_saved/resource_submitted/task_claimed/submission_revision/review_decision/evidence_issued/feedback_responded |
| `entityType` / `entityId` / `title` | String / String / String? | soft reference + display snapshot |
| `idempotencyKey` | String | unique with userId |
| `durationSeconds` / `durationKind` | Int? / String | CHECK >= 0; kind in measured/estimated/unavailable |
| `metadata` | Json? | small context (slug, correct, decision…) |
| `occurredAt` / `createdAt` | DateTime | UTC; tz bucketing at query time |

### LearningGoal
| Field | Type | Constraints |
|---|---|---|
| `id` / `userId` | String | PK uuid / FK User Cascade; index (userId, status) |
| `title` / `description` | String / String? | |
| `metricType` | String | CHECK lessons/activities/quizzes/contributions/learning_time |
| `targetValue` | Float | CHECK > 0 |
| `periodStart` / `targetDate` / `completedAt` | DateTime / DateTime? / DateTime? | progress counts activity since periodStart |
| `status` | String | CHECK active/completed/archived |

### UserAchievement
| Field | Type | Constraints |
|---|---|---|
| `id` / `userId` / `code` | String | PK uuid / FK User Cascade / definition code; unique (userId, code) |
| `earnedAt` / `createdAt` / `metadata` | DateTime / DateTime / Json? | milestone marker, not evidence |

### Generated search columns
`searchVector tsvector GENERATED ALWAYS ... STORED` + GIN index on
LearningPath, Topic, Resource, ContributionTask, Note (weights A title,
B keywords, C description), plus pg_trgm GIN title indexes on the four
public tables. Helper `public.aptiverse_join_text(text[])` is an immutable
wrapper around array_to_string for generated expressions. Prisma sees the
columns as `Unsupported("tsvector")?`; queries use raw parameterized SQL.


## B02 additions (migration `20261224200000_b02_projects_workspace`)

Additive/non-destructive. Free-string enums are Zod-validated in the API and
backstopped by DB CHECK constraints. All timestamps UTC.

### Project
Catalogue (published/public, stable slug id) or personal (private, owner).

| Field | Type | Constraints |
|---|---|---|
| `id` / `slug` | String | PK (catalogue id = slug) / unique |
| `title` / `summary` / `description` | String | |
| `category` | String | index |
| `level` / `mode` | String | CHECK beginner/intermediate/advanced; guided/independent |
| `status` / `visibility` | String | CHECK draft/published/archived; public/private; indexes |
| `ownerId` | String? | FK User; CHECK private ⇒ owner present |
| `featured` | Boolean | index |
| `estimatedHoursMin/Max` | Int? | CHECK min ≤ max when both present |
| `functionalRequirements` / `nonFunctionalRequirements` | String[] | |
| `architecture` | Json? | `{layers[], facts[]}` |
| `publishedAt` / `createdAt` / `updatedAt` | DateTime?/DateTime | |
| `searchVector` | tsvector | generated (A title, B category/slug, C summary/description), GIN + trigram title index; migration-owned |

### Technology / Skill
Stable slug id, unique `slug` and `name`. Joined via `ProjectTechnology`
(PK project+technology, `position`) and `ProjectSkill` (PK
project+skill+kind; kind CHECK required/prerequisite).

### ProjectMilestone / ProjectTask
Deterministic ids (`task-platform-m01`, `…-t01`). Unique
`(projectId, position)` / `(milestoneId, position)`. `required` flags drive
server progress; optional tasks never block a milestone.

### ProjectResource
`projectId` FK, nullable `resourceId` FK to curated `Resource`, own
title/url/sourceLabel/kind/position fallback.

### ProjectEnrollment
Unique `(userId, projectId)` (duplicate-safe enroll). Status CHECK
active/paused/archived/completed — completed/verified set server-side only
on review acceptance. Repository/deployment/README URLs, branch, summary,
`startedAt`/`lastActivityAt`/`completedAt`/`verifiedAt`.

### SavedProject
Composite PK `(userId, projectId)`; index `(userId, createdAt)`.

### ProjectTaskProgress
Composite PK `(enrollmentId, taskId)`; status CHECK
pending/in_progress/completed; rows created transactionally at enrollment;
a missing row still means pending (future catalogue tasks).

### ProjectWorkspaceItem
Enrollment-scoped (owner-only through enrollment). Kind CHECK
note/test_case/deliverable/architecture_decision/custom_task; status CHECK
open/passed/failed/done; title/body/url/position. Custom tasks are personal
and excluded from required progress.

### Existing models altered additively
- `Submission.taskId` nullable + nullable unique `projectEnrollmentId` FK;
  CHECK exactly one subject.
- `SubmissionRevision.prUrl` nullable + nullable
  `repositoryUrl`/`deploymentUrl`/`readmeUrl`; CHECK ≥1 URL; unique
  `(submissionId, n)` retained; immutable.
- `SkillEvidence.taskId` nullable + nullable `projectId` FK (SetNull);
  CHECK exactly one subject; unique `submissionId` retained (evidence once).
- `LearningActivity` gains project types: project_enrolled,
  project_task_completed, project_milestone_completed, project_submitted,
  project_review_decision, project_verified (metadata carries
  projectId/slug/enrollmentId).

## B03 additions (migration `20261224300000_b03_review_engine`)

- `ReviewRubric` / `ReviewRubricVersion` / `ReviewRubricCriterion`:
  versioned rubrics (`rubric-contribution-v1`, `rubric-project-v1`; 10
  required + 2 optional criteria each, threshold 100). Published versions
  immutable; seed never overwrites criteria.
- `ReviewRequest`: one review cycle per `SubmissionRevision` (unique
  `revisionId`); `domain` contribution|project, `status`
  PENDING|ASSIGNED|IN_REVIEW|DECIDED|CANCELLED|EXPIRED, `outcome`
  ACCEPTED|CHANGES_REQUESTED|REJECTED (present iff DECIDED, DB check),
  pinned `rubricVersionId`, `dueAt`, `isResubmission`.
- `ReviewAssignment`: reviewer assignment lifecycle; partial unique index
  allows one ACTIVE per request; `expiresAt`, release/reassign reasons.
- `Review`: draft/finalized/superseded workspace per assignment, private
  `summary`, optimistic-lock `version`, `totalScore`.
- `ReviewCriterionResult`: unique `(reviewId, criterionId)`; score/passed.
- `ReviewDecision`: unique per request and per review; outcome, score,
  reason, decidedBy/at — finalized decisions are immutable.
- `ReviewActivity`: append-only audit with unique `dedupeKey`.
- `ReviewerProfile`: availability, capacity (1–20), expertise[].
- Altered additively: `ReviewFeedback` (+review/request/criterion links,
  `revisionN`, `visibility` draft|published), `SkillEvidence` (+unique
  `reviewRequestId`/`reviewId`, `criteriaTotal`, `totalScore`),
  `Notification` (+`type`, unique `dedupeKey`).

## B04 additions (migration `20261224400000_b04_portfolio_profiles`)

18 models, all additive; no existing table altered destructively.

- `UserProfile`: 1:1 User; unique normalized lowercase `handle`
  (case-insensitive uniqueness), displayName/headline/summary/about/
  location/availability/focus, `visibility` public|unlisted|private,
  private `contactEmail` + `showContactEmail` opt-in, `allowContact`,
  avatar/cover media ids, moderation `restricted` + reason, optimistic
  `version`.
- `HandleHistory`: old handle → user, `reservedUntil` (+365 days);
  308 redirect + anti-impersonation reservation.
- `Portfolio`: 1:1 User; `status` draft|published|unpublished,
  visibility, template/accent, resume media + visibility, `version`,
  `publishedVersion/At`, immutable `publishedSnapshot` JSON,
  denormalized published display/headline/search text (public only;
  cleared on unpublish), generated `searchVector` over published text.
- `PortfolioSection`: unique (portfolioId,key), visible, position.
- `PortfolioSkill`: claim rows; unique (portfolioId,normalizedName);
  `claimedLevel` beginner|intermediate|advanced is a claim only —
  verification (1 Self-reported / 2 Learning-backed / 3 Verified
  evidence) is derived at read time, never stored.
- `PortfolioProject` / `PortfolioContribution` / `PortfolioEvidence`:
  showcase selections with visibility + position; aptiverse rows FK own
  enrollment/submission/evidence, external rows self-reported (DB CHECK
  XOR). Removing a selection never deletes the underlying record.
- `EducationRecord` / `ExperienceRecord` / `CertificationRecord`:
  user-owned (not portfolio-owned) self-reported records reusable by B05
  resume/applications; date-order CHECKs; certification expiry derived.
- `SocialLink`: unique (userId,platform,normalizedUrl); manual links,
  `verified` always false in B04 (typed URL ≠ OAuth verification).
- `PortfolioPublication`: publish/unpublish history with snapshot copy.
- `PortfolioViewDaily` / `PortfolioViewReceipt`: daily aggregates +
  daily-salted HMAC dedupe receipts; no raw IP/UA stored.
- `MediaAsset`: avatar/cover/resume metadata; bytes in storage adapter
  (`MEDIA_STORAGE_DIR`), never large PG binaries.
- `PortfolioContactMessage`: visitor→owner messages (owner email never
  exposed). `PortfolioReport`: public reports for B06 moderation.

## B05 jobs & applications

- `Organization`: slug unique, platform `verificationStatus`
  unverified|pending|verified|rejected, `isDemo` fictional label,
  status active|suspended. `OrganizationMember`: unique (org,user),
  role owner|admin|recruiter|viewer, status active|invited|removed.
- `Job`: slug unique, status DRAFT|PUBLISHED|PAUSED|CLOSED|ARCHIVED,
  employment/workplace enums, salary min/max + currency/period/visible,
  experience range, deadline, applicationMethod native|external,
  `isDemo`, optimistic `version`, generated `searchVector`.
- `JobSkill`: PK (job,normalizedName,kind required|preferred).
  `JobScreeningQuestion`: type short/long/yes-no/single/multi/numeric/
  url, options JSON, range/length bounds, unique (job,position).
  `JobStatusHistory`: append-only publication audit.
- `SavedJob`: PK (user,job). `JobAlert`: query + filters JSON +
  frequency; delivery configured-only.
- `JobApplication`: candidate + job (native) or external fields,
  status DRAFT…WITHDRAWN, draft candidate fields, consent, idempotency
  key, partial unique active native (candidate,job).
- `ApplicationSnapshot`: 1:1 immutable submission JSON.
  `ApplicationDocument`: kind resume|cover_letter|supporting, FK
  MediaAsset bytes, checksum. `ApplicationEvidenceSelection`:
  evidence XOR project, explicit selection + snapshot data.
  `ApplicationAnswer`: unique (application,question), prompt/type
  snapshot, value JSON. `ApplicationStatusHistory`: append-only,
  candidateNote vs internalNote. `ApplicationInterview`: scheduledAt
  UTC + timezone label, duration, type, meetingUrl (private), status.

## B06 recruitment/ATS additions (migration `20261224600000_b06_recruitment_ats`)

84 → 103 models. All timestamps UTC. Enum-like fields are strings with DB
CHECK constraints + API Zod validation. Full design:
`docs/backend/B06/database-design.md`.

- `OrganizationInvitation`: organizationId FK, email + normalizedEmail,
  role (never owner), tokenHash (SHA-256 only; raw token returned once),
  status pending/accepted/declined/revoked/expired, expiresAt, invitedById,
  acceptedById. Partial unique: one pending per (organizationId,
  normalizedEmail).
- `HiringTeamMember`: jobId + userId unique, organizationId, teamRole
  lead/recruiter/hiring_manager/interviewer/viewer, canViewDocuments,
  status active/removed. Scopes manager/interviewer/viewer access.
- `RecruitmentPipeline` / `PipelineStage`: per-job pipeline; stage key,
  label, position, kind active/terminal, candidateStatus mapping,
  candidateLabel. Keys/terminal/mapping immutable after creation.
- `ApplicationStageHistory`: append-only from/to stage ids + keys, actorId,
  candidateNote (candidate-safe) vs internalNote (never serialized to
  candidates), dedupeKey unique.
- `CandidateNote`: applicationId, authorId, visibility team/private, body.
  Private = author only. Audit stores existence, never body.
- `CandidateTag` / `ApplicationTag`: org-scoped tag, unique
  (organizationId, normalizedName); application link unique
  (applicationId, tagId). Protected-attribute names rejected in API.
- `EvaluationCriterion`: job-scoped (nullable jobId for org defaults),
  name, description, weight, maxScore, position, active (soft-deactivate).
- `CandidateEvaluation` / `EvaluationCriterionResult`: evaluatorId, status
  draft/submitted, recommendation strong_yes/yes/mixed/no/strong_no,
  summary/strengths/concerns/clarification, evidenceRefs (candidate-selected
  only), overallScore (weighted %), version. Partial unique: one draft per
  (applicationId, evaluatorId). Submitted rows immutable in API.
- `InterviewParticipant`: unique (interviewId, userId), role, status.
- `InterviewFeedback`: unique (interviewId, authorId), status
  draft/submitted, rating 1–5, recommendation, strengths/concerns/notes.
  Draft private to author; submitted immutable; never candidate-visible.
- `InterviewHistory`: append-only interview action log.
- `JobOffer` / `OfferRevision`: status
  draft/pending_approval/approved/sent/accepted/declined/withdrawn/expired,
  currentRevision, createdById/approvedById, sentAt/expiresAt/acceptedAt/
  declinedAt/withdrawnAt, version. Partial unique: one active
  (draft/pending_approval/approved/sent) offer per application. Revision:
  title, employmentType, location, compensationAmount (integer minor/major
  unit as entered), currency, compensationPeriod year/month/hour,
  startDate, terms, status. Sent revisions immutable.
- `ApplicationInformationRequest`: message (candidate-visible), status
  pending/responded/closed, response, requestedById, respondedAt.
- `JobRevision`: append-only job snapshot JSON + changedById + action.
- `RecruitmentAuditLog`: organizationId, actorId (nullable), action,
  entityType/entityId, sanitized metadata JSON (no passwords/tokens/
  resume/phone), createdAt. DB trigger `aptiverse_audit_append_only`
  rejects UPDATE/DELETE.

Altered additively: `Job.department`; `JobScreeningQuestion.version`;
`JobApplication.currentStageId/stageEnteredAt/assignedToId/
rejectionReasonCode` (+ trigram indexes on fullName/email);
`ApplicationInterview.organizationId/jobId/title/kind/instructions/
cancelledAt/completedAt/version`; `OrganizationMember` role/status CHECKs
widened (six roles; active/invited/suspended/removed).

## B07 Messaging/Inbox

- `Conversation`: type DIRECT/GROUP/PROJECT/REVIEW/RECRUITMENT/SUPPORT,
  directKey unique, explicit context FKs (project/review/application/org/
  job), lastSequence/preview, isDemo. Context-shape CHECK + partial uniques.
- `ConversationParticipant`: unique (conversationId,userId), role/status,
  visible/delivered/read/hidden sequence cursors (read ≤ delivered CHECK),
  archivedAt/mutedUntil/pinnedAt per participant.
- `Message`: senderId null = SYSTEM, type, body/linkUrl, clientMessageId
  (unique per sender), sequence (unique per conversation), replyToId,
  edit/delete metadata, generated searchVector + GIN + trigram.
- `MessageRevision` / `MessageAttachment` (opaque storageKey, sha256,
  draft state) / `MessageReaction` / `MessageHiddenFor`.
- `ConversationInvitation` (GROUP_INVITE/PROJECT_INVITE/DIRECT_REQUEST),
  `UserBlock`, `MessageReport`, `MessagingPreference`,
  `MessagingAuditLog` (append-only, metadata allowlist).

## B08 Settings/Preferences/Privacy/Security (126 models total)

- `TwoFactor` + `User.twoFactorEnabled`: official Better Auth plugin table
  (secret/backup codes never serialized).
- `UserPreference`: theme/density/sidebar/reduceMotion, language (en),
  timezone, date/time format, week start, fontScale, contrast/focus/hints.
- `PrivacyPreference`: activity/learning visibility, locationVisible,
  searchDiscoverable, recruiterDiscoverable, evidenceDefaultVisibility.
- `NotificationPreference` (unique user+category) + `NotificationSchedule`
  (quiet hours/digest; scheduler not running).
- `DeveloperPreference` (Monaco), `LearningPreference`, `CareerPreference`
  (salary private by default).
- `SecurityEvent`: append-only, masked IP, metadata allowlist.
- `DataExportRequest`: format/status/sections/size/expiry; storageKey private.
- `AccountLifecycle`: active/deactivated/deletion_pending/deleted.

## B09 Curriculum Studio / LCMS (148 models total)

- `Course`/`PathCourse`/`CurriculumModule`: reusable courses, ordered
  modules/topics, editorialStatus DRAFT/IN_REVIEW/CHANGES_REQUESTED/
  APPROVED/PUBLISHED/ARCHIVED, revision, slugs.
- `LessonDraft`: one per topic, structured document, monotonic revision,
  baseVersionNumber. `LessonVersion`: immutable snapshots (trigger),
  published pointer on Topic.
- `AssessmentVersion`/`AssessmentQuestion`/`AssessmentAttempt`: correct
  answers + explanations server-only; attempts pinned, never regraded.
- `ExerciseVersion`/`ExerciseAttempt`: private tests + reference solution
  author-only; attempts stored, not executed (B16).
- `CurriculumObjective`/`CurriculumPrerequisite`/`CurriculumSkillLink`:
  polymorphic validated refs, cycle-checked prerequisites.
- `LessonResource`, `ContentAsset` (sanitized SVG, private visibility),
  `ContentReviewRequest`/`ContentReviewFeedback`, `ContentPublication`,
  `ScheduledPublication` (UTC + timezone label, operator-processed),
  `CurriculumRoleAssignment`, `CurriculumAuditLog` (append-only),
  `CurriculumGeneration` (simulation-template).
- Extended: `LearningPath`/`Topic` editorial metadata,
  `TopicProgress.completedVersionNumber`, `Resource` attribution/license/
  visibility/linkStatus/owner.

## B10 Administration / Moderation / Operations (175 models total)

- `PlatformRole`/`PlatformPermission`/`PlatformRolePermission`/
  `PlatformRoleAssignment`: RBAC. System roles SUPER_ADMIN,
  PLATFORM_ADMIN, MODERATOR, SUPPORT_AGENT, AUDITOR; 52 `admin.*`
  permissions; assignment revocation via `revokedAt` (history kept),
  partial unique on active (user, role), optional `expiresAt`.
- `ContentReport`: explicit nullable target FKs (user/org/job/portfolio/
  resource/project/message/topic/submission), exactly-one CHECK,
  `dedupeKey` unique (reporter+target+category+UTC day), publicId
  `RPT-YYYY-XXXXXX`, reporter privacy by DTO.
- `ModerationCase`/`ModerationCaseReport`/`ModerationCaseAssignment`:
  states OPEN..CLOSED, priority, version (optimistic concurrency),
  reopenCount, publicId `MOD-...`; assignment history append-only.
- `ModerationEvidence`: snapshot JSON (redacted), source refs,
  sha256 `integrityHash`, visibility, retentionUntil.
- `ModerationNote`/`ModerationNoteRevision`: internal only, author-only
  edit, revision history.
- `ModerationDecision`: type/status, policyRefs, rationale/findings,
  approval link; findings/decision/execution separate.
- `EnforcementAction`: kind/status, explicit target FKs,
  `previousState` for exact restore, expiresAt (expired never
  effective), idempotencyKey unique.
- `ModerationAppeal`: appellant, enforcement/case FKs, partial unique
  active appeal per appellant+enforcement, outcome upheld/modified/
  reversed, publicId `APL-...`.
- `SecurityIncident`/`SecurityIncidentUpdate`: category, SEV-1..4,
  status, containment/resolution, publicId `INC-...`.
- `AdminAuditLog`: append-only (DB trigger), hash chain
  (`prevHash`/`hash`), actor/action/target/reason/outcome/request,
  redacted before/after; tamper-evident, not tamper-proof vs DB admin.
- `PlatformSetting`/`PlatformSettingHistory`: typed keys (21), version;
  secrets never stored here.
- `FeatureFlag`/`FeatureFlagHistory`: registry keys (12), rollout %,
  audience JSON, environment, version.
- `PlatformAnnouncement`: audience, draft/scheduled/published/archived,
  publishAt/expiresAt, deduped delivery.
- `HighRiskApproval`: kind, immutable params + `paramsHash`, requester/
  approver separation, expiry, executed/failed.
- `AdminExportRequest`: kind, approval link, private storageKey,
  rowCount, expiresAt.
- `OperationsJobRun`: allowlisted jobKey, status, attempts, redacted
  result/error.
- `SupportTicket`/`SupportTicketMessage`: publicId `SUP-...`, internal
  notes flagged and hidden from requester.


## B11 Help / Support / Policies / Status (195 models total, +20)

- `HelpCategory`: slug unique, parent (cycle-safe), order/icon/status.
- `HelpArticle`/`HelpArticleVersion`: published snapshot + single draft;
  monotonic versions, immutable published (trigger), FTS tsvector.
- `HelpTag`/`HelpArticleTag`/`HelpArticleRelation`: tags + related pairs.
- `HelpArticleFeedback`: one per article+user or guest-key hash.
- `HelpArticleViewDaily`: aggregate daily views only (no user/IP).
- `HelpFaq`: question/answer/category/order/status/related article, FTS.
- `SupportTicket` (extended): owner XOR guest (token hash/expiry),
  lifecycle status, escalation, duplicate link, resolution, dedupe keys.
- `SupportTicketMessage` (extended) + `SupportTicketMessageRevision`:
  replies/internal notes with edit history.
- `SupportTicketAttachment`: opaque key, sniffed mime, SHA-256, private.
- `SupportTicketAssignment`/`SupportTicketEvent`: append-only history.
- `SupportTicketSatisfaction`: one rating per ticket, updatable.
- `PolicyDocument`/`PolicyVersion`: key/slug unique, draft/review/
  published/superseded, effective vs published timestamps, legal-review
  status (default unreviewed), immutable published versions.
- `PolicyAcceptance`: append-only, unique user+version, masked IP.
- `CookieConsent`: optional category choices; necessary always on.
- `ServiceIncident`/`ServiceIncidentUpdate`: public incidents only,
  separate from internal `SecurityIncident`.

## B15 Career (275 models)
- CareerProfile/Role/Version/RoleSkill/Goal/Plan/PlanItem/ReadinessSnapshot/Task: private preparation state, versioned catalogue.
- Resume/Version/Template/Analysis, CoverLetter/Version, CareerDocumentExport: private structured documents, immutable versions, export receipts.
- CareerMilestone/BehavioralNote/InterviewPrepProgress/CareerDocumentShare: milestones, private STAR notes, checklist, revocable shares.

## B16 Practice (289 models)
- PracticeTemplate/Question/CodingProblem/CodingTestCase: catalogue, hidden tests server-only.
- PracticeSession/SessionQuestion/Answer: server-timed sessions, immutable snapshots, revisioned answers.
- CodingSubmission/ExecutionJob/ExecutionTestResult: immutable submissions, PG queue, aggregate results.
- PracticeEvaluation/CriterionResult/Participant/IntegrityEvent: rubric evaluation, peer invitations, contextual integrity.
