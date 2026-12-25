# P17 — Review Queue

Route: `/reviews` · Access: Reviewer (guest = labelled sign-in state,
learner = permission-denied; no sample rows)

B03: real TanStack Query server state against the unified review engine
(`GET /api/v1/reviews/queue|assigned|completed`, `queue/summary`,
`me/analytics|activity|preferences`). Claim/release/reassign/conflict are
real mutations with cache invalidation and server errors surfaced.
`ReviewQueue.tsx` is composition only; state in `hooks/`, rendering in
`components/`, `tabs/`, `drawers/`, `dialogs/`; `data/reviewQueue.constants.ts`
holds tabs/chips/guidelines only (no data). Future-domain chips
(Coding Exercises/Architecture/Documentation) are disabled "soon".

States: A Queue, B Unassigned, C My Active, D Resubmissions, E Completed,
F History, G Submission Preview, H Filters, I Preferences, J Claim,
K Guidelines, L Release, M Reassignment, N Conflict of Interest.
Own work cannot be claimed (server-enforced); empty view shows
"No submissions in this view."
