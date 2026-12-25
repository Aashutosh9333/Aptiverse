# ER Diagram — APTIVERSE database (195 models)

Generated from `apps/api/prisma/schema.prisma` (B11, 24 Dec 2026; 195 models — B11 +20 help/support/policy/status models, see B11 section at end; B10, 175 models — B10 +27 admin/moderation/operations models, see B10 section at end; originally B04, 69 models — B01 +5, B02 +12 project/workspace, B03 +10 review-engine, B04 +18 portfolio/profile models; generated tsvector search columns on LearningPath/Topic/Resource/ContributionTask/Note/Project) and kept in
sync with it manually — regenerate/check whenever the schema changes.
Field-level detail, constraints and delete behaviour: [data-dictionary.md](data-dictionary.md).
Conventions, dev/test separation, migration workflow: [README.md](README.md).

Notes:
- `User`, `Session`, `Account`, `Verification` are Better Auth tables; do not rename fields.
- `ContributionTask.id`, `Submission.id`, `SkillEvidence.id` are human-readable ids set by the app, not UUIDs.
- `SkillEvidence` has exactly one subject (DB CHECK): `taskId` (contribution) or `projectId` FK (B02 project). `Submission` likewise: `taskId` or unique `projectEnrollmentId` FK.
- `Note.linkedTopicId` is a plain string (no FK) — optional soft link to a topic.
- Status/role/category fields are free strings validated in the API layer, not DB enums.

```mermaid
erDiagram
  User {
    string id PK
    string name
    string email UK
    boolean emailVerified
    string image
    boolean isAnonymous
    string role
    boolean banned
    string banReason
    datetime banExpires
    datetime createdAt
    datetime updatedAt
  }
  Session {
    string id PK
    string token UK
    string userId FK
    datetime expiresAt
    string ipAddress
    string userAgent
    string impersonatedBy
    datetime createdAt
    datetime updatedAt
  }
  Account {
    string id PK
    string userId FK
    string accountId
    string providerId
    string accessToken
    string refreshToken
    string idToken
    datetime accessTokenExpiresAt
    datetime refreshTokenExpiresAt
    string scope
    string password
    datetime createdAt
    datetime updatedAt
  }
  Verification {
    string id PK
    string identifier
    string value
    datetime expiresAt
    datetime createdAt
    datetime updatedAt
  }
  LearningPath {
    string id PK
    string slug UK
    string title
    string description
    string status
    datetime createdAt
    datetime updatedAt
  }
  Topic {
    string id PK
    string pathId FK
    string slug
    string title
    string module
    int position
    string status
    datetime createdAt
    datetime updatedAt
  }
  TopicProgress {
    string id PK
    string userId FK
    string topicId FK
    string status
    datetime completedAt
    datetime updatedAt
  }
  Note {
    string id PK
    string userId FK
    string title
    json content
    int schemaVersion
    int revision
    string notebook
    string_array tags
    string linkedTopicId
    boolean pinned
    datetime deletedAt
    datetime createdAt
    datetime updatedAt
  }
  Resource {
    string id PK
    string source
    string title
    string type
    string description
    string level
    string access
    string_array tags
    string url UK
    string status
    datetime createdAt
    datetime updatedAt
  }
  Collection {
    string id PK
    string userId FK
    string title
    datetime createdAt
    datetime updatedAt
  }
  CollectionItem {
    string collectionId PK FK
    string resourceId PK FK
    datetime addedAt
  }
  SavedResource {
    string userId PK FK
    string resourceId PK FK
    string status
    datetime createdAt
  }
  Enrollment {
    string id PK
    string userId FK
    string pathId FK
    datetime createdAt
  }
  LessonBookmark {
    string userId PK FK
    string topicId PK FK
    datetime createdAt
  }
  QuizAttempt {
    string id PK
    string userId FK
    string topicId FK
    string answer
    boolean correct
    datetime createdAt
  }
  ResourceSubmission {
    string id PK
    string userId FK
    string title
    string url
    string status
    datetime createdAt
    datetime updatedAt
  }
  ContributionTask {
    string id PK
    string title
    string description
    int level
    string_array skills
    string status
    datetime createdAt
    datetime updatedAt
  }
  SavedTask {
    string userId PK FK
    string taskId PK FK
    datetime createdAt
  }
  TaskClaim {
    string id PK
    string userId FK
    string taskId FK
    string status
    datetime createdAt
    datetime updatedAt
  }
  Submission {
    string id PK
    string taskId FK
    string contributorId FK
    string reviewerId FK
    string status
    boolean_array criteria
    datetime createdAt
    datetime updatedAt
  }
  SubmissionRevision {
    string id PK
    string submissionId FK
    int n
    string prUrl
    string summary
    string artifacts
    int acSelf
    datetime createdAt
  }
  ReviewFeedback {
    string id PK
    string submissionId FK
    string authorId FK
    string category
    string text
    string response
    boolean resolved
    datetime createdAt
  }
  SkillEvidence {
    string id PK
    string submissionId FK UK
    string taskId
    int revision
    string reviewerName
    int criteriaPassed
    string visibility
    boolean shareRevoked
    boolean inPortfolio
    datetime createdAt
    datetime updatedAt
  }
  Notification {
    string id PK
    string userId FK
    string text
    string href
    boolean read
    datetime createdAt
  }
  User ||--o{ Session : "user"
  User ||--o{ Account : "user"
  LearningPath ||--o{ Topic : "path"
  User ||--o{ TopicProgress : "user"
  Topic ||--o{ TopicProgress : "topic"
  User ||--o{ Note : "user"
  User ||--o{ Collection : "user"
  Collection ||--o{ CollectionItem : "collection"
  Resource ||--o{ CollectionItem : "resource"
  User ||--o{ SavedResource : "user"
  Resource ||--o{ SavedResource : "resource"
  User ||--o{ Enrollment : "user"
  LearningPath ||--o{ Enrollment : "path"
  User ||--o{ LessonBookmark : "user"
  Topic ||--o{ LessonBookmark : "topic"
  User ||--o{ QuizAttempt : "user"
  Topic ||--o{ QuizAttempt : "topic"
  User ||--o{ ResourceSubmission : "user"
  User ||--o{ SavedTask : "user"
  ContributionTask ||--o{ SavedTask : "task"
  User ||--o{ TaskClaim : "user"
  ContributionTask ||--o{ TaskClaim : "task"
  ContributionTask ||--o{ Submission : "task"
  User ||--o{ Submission : "contributor"
  User |o--o{ Submission : "reviewer"
  Submission ||--o{ SubmissionRevision : "submission"
  Submission ||--o{ ReviewFeedback : "submission"
  User ||--o{ ReviewFeedback : "author"
  Submission ||--|| SkillEvidence : "submission"
  User ||--o{ Notification : "user"
  SearchHistory {
    string id PK
    string userId FK
    string query
    string normalizedQuery
    json filters
    int resultCount
    int searchCount
    datetime lastSearchedAt
  }
  SearchEventDaily {
    string id PK
    string normalizedQuery
    string query
    date day
    int searchCount
  }
  LearningActivity {
    string id PK
    string userId FK
    string type
    string entityType
    string entityId
    string title
    string idempotencyKey
    int durationSeconds
    string durationKind
    json metadata
    datetime occurredAt
  }
  LearningGoal {
    string id PK
    string userId FK
    string title
    string metricType
    float targetValue
    datetime periodStart
    datetime targetDate
    string status
  }
  UserAchievement {
    string id PK
    string userId FK
    string code
    datetime earnedAt
  }
  User ||--o{ SearchHistory : "user"
  User ||--o{ LearningActivity : "user"
  User ||--o{ LearningGoal : "user"
  User ||--o{ UserAchievement : "user"
```
SearchEventDaily intentionally has no user FK (anonymous trending aggregate).
`searchVector` generated tsvector columns (GIN-indexed) exist on LearningPath,
Topic, Resource, ContributionTask, Note and Project; they are migration-owned
and not shown as Prisma fields beyond `Unsupported("tsvector")`.

## B02 project/workspace entities (migration `20261224200000_b02_projects_workspace`)

```mermaid
erDiagram
  Project {
    string id PK "slug for catalogue"
    string slug UK
    string title
    string category
    string level "beginner/intermediate/advanced"
    string mode "guided/independent"
    string status "draft/published/archived"
    string visibility "public/private"
    string ownerId FK "personal projects"
    boolean featured
    int estimatedHoursMin
    int estimatedHoursMax
    json architecture
    datetime publishedAt
  }
  Technology { string id PK string slug UK string name UK }
  Skill { string id PK string slug UK string name UK }
  ProjectTechnology { string projectId PK,FK string technologyId PK,FK int position }
  ProjectSkill { string projectId PK,FK string skillId PK,FK string kind PK "required/prerequisite" }
  ProjectMilestone {
    string id PK
    string projectId FK
    int position "unique per project"
    string title
    boolean required
  }
  ProjectTask {
    string id PK
    string milestoneId FK
    int position "unique per milestone"
    string title
    boolean required
  }
  ProjectResource {
    string id PK
    string projectId FK
    string resourceId FK "nullable curated Resource"
    string title
    string url
    int position
  }
  ProjectEnrollment {
    string id PK
    string userId FK
    string projectId FK "unique with userId"
    string status "active/paused/archived/completed"
    string repositoryUrl
    string deploymentUrl
    string readmeUrl
    datetime startedAt
    datetime completedAt
    datetime verifiedAt
  }
  SavedProject { string userId PK,FK string projectId PK,FK datetime createdAt }
  ProjectTaskProgress {
    string enrollmentId PK,FK
    string taskId PK,FK
    string status "pending/in_progress/completed"
    datetime completedAt
  }
  ProjectWorkspaceItem {
    string id PK
    string enrollmentId FK
    string kind "note/test_case/deliverable/architecture_decision/custom_task"
    string title
    string status "open/passed/failed/done"
    int position
  }
  User ||--o{ Project : "owns personal"
  User ||--o{ ProjectEnrollment : "enrolls"
  User ||--o{ SavedProject : "saves"
  Project ||--o{ ProjectTechnology : ""
  Technology ||--o{ ProjectTechnology : ""
  Project ||--o{ ProjectSkill : ""
  Skill ||--o{ ProjectSkill : ""
  Project ||--o{ ProjectMilestone : ""
  ProjectMilestone ||--o{ ProjectTask : ""
  Project ||--o{ ProjectResource : ""
  Resource ||--o{ ProjectResource : "curated link"
  Project ||--o{ ProjectEnrollment : ""
  Project ||--o{ SavedProject : ""
  ProjectEnrollment ||--o{ ProjectTaskProgress : ""
  ProjectTask ||--o{ ProjectTaskProgress : ""
  ProjectEnrollment ||--o{ ProjectWorkspaceItem : ""
  ProjectEnrollment ||--o| Submission : "project submission (unique)"
  Project ||--o{ SkillEvidence : "project evidence"
```

`Submission.taskId`/`projectEnrollmentId` and `SkillEvidence.taskId`/`projectId`
are mutually exclusive subjects enforced by DB CHECKs (exactly one non-null).
`SubmissionRevision` gained nullable `repositoryUrl`/`deploymentUrl`/`readmeUrl`
with `prUrl` nullable; CHECK requires at least one URL. Revisions stay
immutable (no update/delete endpoint).

## B03 review-engine entities (migration `20261224300000_b03_review_engine`)

```mermaid
erDiagram
  ReviewRubric ||--o{ ReviewRubricVersion : ""
  ReviewRubricVersion ||--o{ ReviewRubricCriterion : ""
  ReviewRubricVersion ||--o{ ReviewRequest : "pinned version"
  Submission ||--o{ ReviewRequest : "one cycle per revision"
  SubmissionRevision ||--o| ReviewRequest : "unique revisionId"
  User ||--o{ ReviewRequest : "contributor"
  ReviewRequest ||--o{ ReviewAssignment : ""
  User ||--o{ ReviewAssignment : "reviewer"
  ReviewAssignment ||--o| Review : ""
  ReviewRequest ||--o{ Review : ""
  Review ||--o{ ReviewCriterionResult : ""
  ReviewRubricCriterion ||--o{ ReviewCriterionResult : ""
  ReviewRequest ||--o| ReviewDecision : "unique"
  Review ||--o| ReviewDecision : "unique"
  ReviewRequest ||--o{ ReviewActivity : "audit"
  ReviewRequest ||--o| SkillEvidence : "unique, on acceptance"
  Review ||--o| SkillEvidence : "unique"
  User ||--o| ReviewerProfile : ""
```

One `ACTIVE` assignment per request (partial unique index). Domain is
derived from the Submission's exactly-one subject; no polymorphic subject
pair. See `docs/backend/B03/database-design.md`.

## B04 portfolio/profile entities (migration `20261224400000_b04_portfolio_profiles`)

```mermaid
erDiagram
  User ||--o| UserProfile : "unique userId, unique normalized handle"
  User ||--o| Portfolio : "unique userId"
  User ||--o{ HandleHistory : "old handles, 365d reservation"
  Portfolio ||--o{ PortfolioSection : "unique (portfolioId,key)"
  Portfolio ||--o{ PortfolioSkill : "unique normalizedName"
  Skill ||--o{ PortfolioSkill : "optional catalogue link"
  Portfolio ||--o{ PortfolioProject : "aptiverse XOR external (CHECK)"
  ProjectEnrollment ||--o{ PortfolioProject : "own enrollment only"
  Portfolio ||--o{ PortfolioContribution : "submission XOR external (CHECK)"
  Submission ||--o{ PortfolioContribution : ""
  Portfolio ||--o{ PortfolioEvidence : "unique evidenceId"
  SkillEvidence ||--o{ PortfolioEvidence : "selection, not ownership"
  User ||--o{ EducationRecord : "self-reported, reusable (B05)"
  User ||--o{ ExperienceRecord : "self-reported, reusable (B05)"
  User ||--o{ CertificationRecord : "self-reported, reusable (B05)"
  User ||--o{ SocialLink : "unique (userId,platform,normalizedUrl), verified=false"
  Portfolio ||--o{ PortfolioPublication : "publish/unpublish history + snapshot"
  Portfolio ||--o{ PortfolioViewDaily : "unique (portfolioId,day) aggregates"
  Portfolio ||--o{ PortfolioViewReceipt : "daily-salted dedupe hashes"
  User ||--o{ MediaAsset : "avatar/cover/resume bytes in storage adapter"
  Portfolio ||--o{ PortfolioContactMessage : "owner inbox, email never exposed"
  Portfolio ||--o{ PortfolioReport : "B06 moderation queue input"
```

`Portfolio.searchVector` is a generated tsvector over published snapshot
text only (draft text never indexed). Public reads serve
`Portfolio.publishedSnapshot` with live revocation/privacy re-checks.
See `docs/backend/B04/database-design.md`.

## B05 jobs/application entities (migration `20261224500000_b05_jobs_applications`)

```mermaid
erDiagram
  User ||--o{ OrganizationMember : "role owner/admin/recruiter/hiring_manager/interviewer/viewer (B06)"
  Organization ||--o{ OrganizationMember : "unique (org,user)"
  Organization ||--o{ Job : "slug unique, status lifecycle"
  Job ||--o{ JobSkill : "required/preferred, unique normalizedName"
  Skill ||--o{ JobSkill : "catalogue link"
  Job ||--o{ JobScreeningQuestion : "draft-only authoring"
  Job ||--o{ JobStatusHistory : "append-only publication audit"
  User ||--o{ SavedJob : "unique (user,job)"
  Job ||--o{ SavedJob : ""
  User ||--o{ JobAlert : "stored preferences"
  User ||--o{ JobApplication : "candidate; partial unique active native"
  Job ||--o{ JobApplication : "native; external rows jobId null"
  JobApplication ||--o| ApplicationSnapshot : "immutable submission snapshot"
  JobApplication ||--o{ ApplicationDocument : "bytes via MediaAsset"
  MediaAsset ||--o{ ApplicationDocument : "storage adapter"
  JobApplication ||--o{ ApplicationEvidenceSelection : "evidence XOR project"
  SkillEvidence ||--o{ ApplicationEvidenceSelection : "explicit selection"
  ProjectEnrollment ||--o{ ApplicationEvidenceSelection : "explicit selection"
  JobApplication ||--o{ ApplicationAnswer : "prompt/type snapshot"
  JobScreeningQuestion ||--o{ ApplicationAnswer : ""
  JobApplication ||--o{ ApplicationStatusHistory : "candidate vs internal note"
  JobApplication ||--o{ ApplicationInterview : "candidate-visible schedule"
```

`Job.searchVector` generated tsvector; search/catalogue eligibility =
PUBLISHED + unexpired. See `docs/backend/B05/database-design.md`.

## B06 recruitment/ATS entities (migration `20261224600000_b06_recruitment_ats`)

84 → 103 models (+19). `OrganizationMember.role` widened to
owner/admin/recruiter/hiring_manager/interviewer/viewer; status
active/invited/suspended/removed. `Job.department`,
`JobApplication.currentStageId/stageEnteredAt/assignedToId/rejectionReasonCode`,
`ApplicationInterview.organizationId/jobId/title/kind/instructions/version`
added. See `docs/backend/B06/database-design.md`.

```mermaid
erDiagram
  Organization ||--o{ OrganizationInvitation : "pending unique (org,normalizedEmail); token hash only"
  Organization ||--o{ RecruitmentPipeline : "per job"
  Job ||--o| RecruitmentPipeline : "default 10 stages"
  RecruitmentPipeline ||--o{ PipelineStage : "key unique per pipeline; terminal fixed"
  Job ||--o{ HiringTeamMember : "unique (job,user); canViewDocuments grant"
  User ||--o{ HiringTeamMember : "job-scoped access"
  JobApplication ||--o{ ApplicationStageHistory : "append-only; internalNote org-only"
  PipelineStage ||--o{ ApplicationStageHistory : "from/to"
  JobApplication ||--o{ CandidateNote : "team vs private (author-only)"
  Organization ||--o{ CandidateTag : "unique normalizedName; protected terms rejected"
  JobApplication ||--o{ ApplicationTag : "unique (application,tag)"
  CandidateTag ||--o{ ApplicationTag : ""
  Job ||--o{ EvaluationCriterion : "weighted; soft-deactivate"
  JobApplication ||--o{ CandidateEvaluation : "one draft per evaluator; submitted immutable"
  CandidateEvaluation ||--o{ EvaluationCriterionResult : "criterion name snapshot"
  ApplicationInterview ||--o{ InterviewParticipant : "unique (interview,user)"
  ApplicationInterview ||--o{ InterviewFeedback : "unique (interview,author); submitted immutable"
  ApplicationInterview ||--o{ InterviewHistory : "append-only"
  JobApplication ||--o{ JobOffer : "one active offer partial unique"
  JobOffer ||--o{ OfferRevision : "sent revisions immutable"
  JobApplication ||--o{ ApplicationInformationRequest : "pending/responded/closed"
  Job ||--o{ JobRevision : "append-only job change snapshots"
  Organization ||--o{ RecruitmentAuditLog : "append-only DB trigger; sanitized metadata"
  User ||--o{ RecruitmentAuditLog : "actor (nullable for system expiry)"
```

## B07 Messaging/Inbox (115 models total)

12 additive models; see `docs/backend/B07/database-design.md`.

```mermaid
erDiagram
  Conversation ||--o{ ConversationParticipant : "unique (conversation,user); cursors"
  User ||--o{ ConversationParticipant : "role/status/archive/mute/pin"
  Conversation ||--o{ Message : "unique (conversation,sequence)"
  User ||--o{ Message : "sender (null = SYSTEM)"
  Message ||--o{ Message : "replyTo (same conversation)"
  Message ||--o{ MessageRevision : "previous bodies (moderation)"
  Message ||--o{ MessageAttachment : "draft = messageId null"
  Message ||--o{ MessageReaction : "unique (message,user,emoji)"
  Message ||--o{ MessageHiddenFor : "delete-for-me PK"
  Conversation ||--o{ ConversationInvitation : "pending partial uniques"
  User ||--o{ UserBlock : "unique pair, no self-block"
  User ||--o{ MessageReport : "reporter/reported"
  User ||--|| MessagingPreference : "B08 seam"
  User ||--o{ MessagingAuditLog : "append-only trigger"
  Project ||--o| Conversation : "one PROJECT conversation"
  Review ||--o| Conversation : "one REVIEW conversation"
  JobApplication ||--o| Conversation : "one RECRUITMENT conversation"
  Organization ||--o{ Conversation : "recruitment scope"
```

## B08 Settings/Preferences/Privacy/Security (126 models total)

11 additive models; see `docs/backend/B08/database-design.md`.

```mermaid
erDiagram
  User ||--o| TwoFactor : "Better Auth TOTP (secret never serialized)"
  User ||--|| UserPreference : "appearance/localization/accessibility"
  User ||--|| PrivacyPreference : "discoverability/visibility defaults"
  User ||--o{ NotificationPreference : "unique user+category"
  User ||--|| NotificationSchedule : "quiet hours/digest"
  User ||--|| DeveloperPreference : "Monaco defaults"
  User ||--|| LearningPreference : "B01 goals untouched"
  User ||--|| CareerPreference : "salary private by default"
  User ||--o{ SecurityEvent : "append-only, masked IP"
  User ||--o{ DataExportRequest : "private expiring files"
  User ||--|| AccountLifecycle : "active/deactivated/deletion"
```

## B09 Curriculum Studio / LCMS (148 models total)

22 additive models; see `docs/backend/B09/database-design.md`.

```mermaid
erDiagram
  LearningPath ||--o{ PathCourse : "ordered, required"
  Course ||--o{ PathCourse : "reusable across paths"
  Course ||--o{ CurriculumModule : "ordered modules"
  CurriculumModule ||--o{ Topic : "stable lesson identity"
  Topic ||--o| LessonDraft : "autosave revision"
  Topic ||--o{ LessonVersion : "immutable snapshots"
  Topic ||--o{ AssessmentVersion : "server-graded"
  AssessmentVersion ||--o{ AssessmentQuestion : "correct server-only"
  AssessmentVersion ||--o{ AssessmentAttempt : "pinned version"
  Topic ||--o{ ExerciseVersion : "private tests author-only"
  ExerciseVersion ||--o{ ExerciseAttempt : "stored, not executed"
  Topic ||--o{ LessonResource : "attached resources"
  Resource ||--o{ LessonResource : "dedupe by URL"
  User ||--o{ CurriculumRoleAssignment : "5 curriculum roles"
  User ||--o{ ContentAsset : "private/published assets"
  Topic ||--o{ ContentReviewRequest : "editorial snapshot"
  ContentReviewRequest ||--o{ ContentReviewFeedback : "general/block"
  User ||--o{ ContentPublication : "publish history"
  User ||--o{ ScheduledPublication : "operator-processed"
  User ||--o{ CurriculumAuditLog : "append-only trigger"
  User ||--o{ CurriculumGeneration : "template simulation"
  Skill ||--o{ CurriculumSkillLink : "required/taught/assessed"
```

## B10 Administration / Moderation / Operations (175 models total, +27)

Explicit FKs only (no polymorphic target columns); exactly-one-target
CHECK on `ContentReport`; partial uniques for active role assignment and
active appeal; append-only trigger + hash chain on `AdminAuditLog`.

```mermaid
erDiagram
  User ||--o{ PlatformRoleAssignment : holds
  PlatformRole ||--o{ PlatformRoleAssignment : granted
  PlatformRole ||--o{ PlatformRolePermission : has
  PlatformPermission ||--o{ PlatformRolePermission : in
  User ||--o{ ContentReport : reports
  ModerationCase ||--o{ ModerationCaseReport : links
  ContentReport ||--o{ ModerationCaseReport : linked
  ModerationCase ||--o{ ModerationCaseAssignment : history
  ModerationCase ||--o{ ModerationEvidence : evidence
  ModerationCase ||--o{ ModerationNote : notes
  ModerationNote ||--o{ ModerationNoteRevision : revisions
  ModerationCase ||--o{ ModerationDecision : decisions
  ModerationCase ||--o{ EnforcementAction : enforcement
  EnforcementAction ||--o{ ModerationAppeal : appealed
  SecurityIncident ||--o{ SecurityIncidentUpdate : updates
  FeatureFlag ||--o{ FeatureFlagHistory : history
  PlatformSetting ||--o{ PlatformSettingHistory : history
  User ||--o{ AdminAuditLog : acts
  User ||--o{ HighRiskApproval : requests
  User ||--o{ AdminExportRequest : exports
  User ||--o{ SupportTicket : opens
  SupportTicket ||--o{ SupportTicketMessage : messages
  PlatformAnnouncement }o--|| User : authored
  OperationsJobRun }o--o| User : triggered
```


## B11 Help / Support / Policies / Status (195 models total, +20)

```mermaid
erDiagram
  HelpCategory ||--o{ HelpCategory : parent
  HelpCategory ||--o{ HelpArticle : contains
  HelpCategory ||--o{ HelpFaq : contains
  HelpArticle ||--o{ HelpArticleVersion : versions
  HelpArticle ||--o{ HelpArticleTag : tagged
  HelpTag ||--o{ HelpArticleTag : tags
  HelpArticle ||--o{ HelpArticleRelation : related
  HelpArticle ||--o{ HelpArticleFeedback : feedback
  HelpArticle ||--o{ HelpArticleViewDaily : views
  HelpFaq }o--o| HelpArticle : related
  SupportTicket ||--o{ SupportTicketMessage : messages
  SupportTicketMessage ||--o{ SupportTicketMessageRevision : revisions
  SupportTicket ||--o{ SupportTicketAttachment : attachments
  SupportTicket ||--o{ SupportTicketAssignment : assignments
  SupportTicket ||--o{ SupportTicketEvent : events
  SupportTicket ||--o| SupportTicketSatisfaction : satisfaction
  SupportTicket }o--o| SupportTicket : duplicateOf
  PolicyDocument ||--o{ PolicyVersion : versions
  PolicyVersion ||--o{ PolicyAcceptance : acceptances
  User ||--o{ PolicyAcceptance : accepts
  User ||--o| CookieConsent : choices
  ServiceIncident ||--o{ ServiceIncidentUpdate : updates
```

## B15 Career
User 1-1 CareerProfile; User 1-n CareerGoal/Resume/CoverLetter/Task/Milestone; CareerRole 1-n CareerRoleVersion 1-n CareerRoleSkill n-1 Skill; CareerGoal 1-n CareerPlan 1-n CareerPlanItem; Resume 1-n ResumeVersion/ResumeAnalysis/CareerDocumentShare.

## B16 Practice
User 1-n PracticeSession 1-n PracticeSessionQuestion 1-1 PracticeAnswer; CodingProblem 1-n CodingTestCase/CodingSubmission 1-n ExecutionJob 1-n ExecutionTestResult; PracticeSession 1-1 PracticeEvaluation 1-n PracticeCriterionResult.
