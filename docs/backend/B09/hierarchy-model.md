# Hierarchy Model

LearningPath → PathCourse (ordered, required) → Course (reusable across
paths) → CurriculumModule (ordered) → Topic (stable lesson identity,
ordered) → LessonDraft / LessonVersion → structured blocks.
Objectives/prerequisites/skill-links are polymorphic rows validated against
real entities in-transaction. Slugs: path/course globally unique, module
unique per course, topic unique per path. Reorder endpoints require the
exact child id set and rewrite positions in one transaction. Move topic to
another module re-derives path from the course's first path attachment and
rejects slug clashes. Duplicate: path shares courses by reference; course/
module/topic copies are new draft topics with copied draft documents; no
enrollments, progress, attempts or publications are copied. Archive is the
removal path; referenced content is never hard-deleted.
