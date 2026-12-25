# Progress Compatibility

Topic identity never changes on reorder/move/rename/republish/archive, so
TopicProgress, LessonBookmark, QuizAttempt, Enrollment and SkillEvidence
rows survive every authoring operation. Completion records
completedVersionNumber; republishing v2 does not reset v1 completions.
Assessment/exercise attempts pin their version. Duplicates start with zero
enrollments/progress. Archived content is learner-invisible but history is
retained; restore re-exposes the same identities. Completion is never
verified skill evidence (B03/B04).
