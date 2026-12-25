# P10 — Submission timeline

Route: `/submissions/[submissionId]`

Access: Author or assigned reviewer

Illustrative SUB-1042 submission timeline with immutable revisions, rendered
below the shared live mock-store panel (`LiveSubmission` from
`@/components/mock/LiveJourney`). Review approval, practice and upstream
merge status stay separate; evidence appears only after acceptance.

Structure:

- `SubmissionTimeline.tsx` — page composition only.
- `components/` — `SubmissionHeader`, `SubmissionStepper`, `SubmissionStats`,
  `SubmissionTabs`, `ReviewBanner`, `TimelineFeed`, `TimelineEvent`,
  `CurrentRevision`, `SubmissionSidebar`.
- `hooks/useSubmissionTimeline.ts` — route id, tab and expand/collapse state.
- `data/submission.mock.ts` — demo timeline content (steps, stats, revisions, checklist).
- `types/submission.types.ts` — detail/meta row, stat and checklist types.

Edge case: A newer revision invalidates pending approval. Retain earlier decisions.
