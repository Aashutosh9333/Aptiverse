# Database Design

126 → 148 models (+22): CurriculumRoleAssignment, Course, PathCourse,
CurriculumModule, CurriculumObjective, CurriculumPrerequisite,
CurriculumSkillLink, LessonDraft, LessonVersion, AssessmentVersion,
AssessmentQuestion, AssessmentAttempt, ExerciseVersion, ExerciseAttempt,
LessonResource, ContentAsset, ContentReviewRequest, ContentReviewFeedback,
ContentPublication, ScheduledPublication, CurriculumAuditLog,
CurriculumGeneration. Extended: LearningPath/Topic (editorialStatus,
metadata, revision, published pointers), TopicProgress
(completedVersionNumber), Resource (attribution/license/visibility/
linkStatus/owner). Migration `20261224900000_b09_curriculum_studio`:
additive, backfills live→PUBLISHED, check constraints, LessonVersion
immutability trigger, audit append-only trigger, indexes on status/parent+
position/assignee/schedule. Timestamps UTC. Polymorphic refs are
service-validated; fixed parents use FKs with Restrict where deletion would
orphan history.
