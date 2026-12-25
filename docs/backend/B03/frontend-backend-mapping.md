# B03 — Frontend ↔ Backend Mapping

| Screen | Before | B03 source |
|---|---|---|
| P17 `/reviews` queue | sample rows + mock store merge, invented counts | `GET /reviews/queue|assigned|completed`, `queue/summary`; TanStack Query; guest = labelled sign-in, learner = permission-denied, no sample rows |
| P17 claim/release/reassign/conflict | local mutation, best-effort API | real mutations, invalidation of queue/summary/analytics/activity, server errors surfaced |
| P17 workload/preferences | local state, fake expertise | `GET/PATCH /reviews/me/preferences` persisted; capacity/availability enforced server-side; expertise match computed server-side |
| P17 performance/activity | literals 38/18h/12, fake weekly bars | `GET /reviews/me/analytics` + `/me/activity`; measured turnaround, real last-7-days, `—` until first completion |
| P11 `/reviews/[id]` | REV-1042 fixture, fake diff/files, mock-store decision | `GET /reviews/:id` (request/review/submission id), rubric criteria PUT, draft PATCH, draft feedback POST, decision POST; artifacts are links only, never fetched/executed |
| P11 guest | same fixture as if real | labelled demo-mode workspace (local prototype journey preserved, clearly marked demo) |
| P10 `/submissions/[id]` | illustrative timeline + store panel | `RealReviewPanel`: cycles, published feedback + contributor response, evidence link; sample below labelled |
| P12 `/evidence/[id]` | illustrative record + store panel | `RealEvidencePanel`: real evidence, owner visibility/revoke; sample below labelled |
| P16 Reviews tab | real (B02) | + link to P11 workspace; feedback now published-only everywhere |
| P14 `/progress` | learning analytics (B01) | + reviewer-only analytics card (own workload/outcomes) |

Mock removed: `features/reviews/queue/data/reviewQueue.mock.ts`,
`features/reviews/revision/data/revision.mock.ts`. Constants (tabs, chips,
guidelines) moved to `data/reviewQueue.constants.ts`; future-domain chips
(Coding Exercises/Architecture/Documentation) are disabled "soon".
