# Analytics Metrics Definitions
Range: ?days=1..366 (default 30) &tz=<IANA> (default UTC); invalid → 422.
- Overview: enrollments, completedLessons, enrolledLessons (live topics in enrolled
  paths), submissions, evidence, quizAttempts (same definitions as /dashboard),
  activityInRange, activeGoals, achievements, streak, learningTime.
- Activity: zero-filled daily counts in tz + byType + recent (limit ≤100).
- Streak: distinct active days (366d window, tz); current allows today-grace
  (streak ending yesterday counts until today ends); longest + activeDays.
- Learning time: measured durations only. No measured sessions exist yet, so
  available=false, measuredSeconds=null, estimatedSeconds=null with an explicit
  note — estimates are never shown as tracked time.
- Courses: per enrolled path total/completed/pct (real denominator), last
  completion, next incomplete lesson.
- Skills: exposure = claimed/submitted tasks carrying the skill; coverage =
  exposure ÷ available tasks with the skill; verified = evidence exists.
  Coverage is not proficiency. Saved-resource tags count as exposure signal.
- Quizzes: attempts/correct/accuracy in range + per-topic + recent.
- Contributions: claims, submissions by status, revisions in range, evidence, reviews given.
- Achievements: deterministic thresholds over activity/evidence counts; milestone
  markers, explicitly not skill evidence.
- Goals: progress counted from LearningActivity since periodStart by metric;
  learning_time goals report unavailable until measured sessions exist.
