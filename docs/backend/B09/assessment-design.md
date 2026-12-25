# Assessment Design

AssessmentVersion per topic (versioned, draft→published with lesson) with
normalized AssessmentQuestion rows: single, multi, true_false, short,
matching, ordering, code_output; options, correct (server-only),
explanation, points, difficulty; passingPercent, maxAttempts, shuffle flag.
Learner DTO excludes correct/explanation. Attempts are server-graded against
the exact version, feedback (incl. explanation) returned only after
submission, historical attempts never regraded. Max attempts enforced per
version. Inline quiz blocks are formative; graded assessments are versions.
