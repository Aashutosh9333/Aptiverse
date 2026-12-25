# B06 Analytics Definitions

All metrics are computed from actual rows (groupBy + distinct stage-reach
query) for jobs in the caller's scope; ranges 7d/30d/90d/all. Rates carry
numerator/denominator and are `null` (rendered "—") when the denominator
is zero. Nothing is fabricated; no protected-attribute breakdowns.

- totalApplications: submitted (non-draft) applications in range, scoped jobs.
- awaitingReview: current SUBMITTED + UNDER_REVIEW (not range-limited).
- stageCounts: current candidates per pipeline stage.
- conversion: distinct applications ever reaching a stage / distinct
  reaching the previous active stage, from stage history.
- offerAcceptance: accepted / ever sent (sent+accepted+declined+expired).
- rejectionRate: rejected / total applications in scope+range.
- medianTimeToHireDays: median submittedAt → HIRED history; null if none.
- weekly: submissions per week in range.
- evaluations / interviewFeedback: draft vs submitted counts in scope.
- Dashboard: active/draft jobs, applications, awaiting review, scheduled
  interviews, active offers, hired, recent applications, upcoming
  interviews, activity. Interviewer dashboard metrics are null (no
  analytics grant); viewer analytics are aggregate, team-scoped.
