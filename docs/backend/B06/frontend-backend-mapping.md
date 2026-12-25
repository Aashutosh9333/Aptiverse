# B06 Frontend–Backend Mapping (audit of P23–P25 + B05)

Audit date: 24 Dec 2026. Baseline: B00–B05 COMPLETE WITH MINOR ISSUES,
84 Prisma models, unit 84 / integration 95 / e2e 34, OpenAPI 206 paths.

## What existed before B06

| Surface | State before B06 | B06 action |
|---|---|---|
| P23 `/hire` HiringWorkspacePage | 100% mock (`hiring.mock.ts`: StackLabs, 248 applications, fictional team/offers/interviews, role switcher in UI) | Rebuilt real: org switch/create, dashboard metrics, jobs, candidates, interviews, evaluations, offers, team/invitations, analytics, company profile, settings/permissions. Mock tree deleted. |
| P24 `/hire/jobs/[jobId]` JobPipelinePage | 100% mock (`pipeline.mock.ts`, Zustand sample board, simulated drag/bulk) | Rebuilt real: server pipeline stages/counts, Kanban drag-drop + accessible move select, search/filter/sort/pagination, bulk, tags, team, interviews/offers/activity/analytics tabs. Mock tree deleted. |
| P25 `/hire/applications/[applicationId]` CandidateReviewPage | 100% mock (`candidate-review.mock.ts`, `applicationId` ignored) | Rebuilt real: authorized candidate detail, snapshot vs current, resume viewer, evidence/projects/answers, scorecard, notes/tags, interviews/feedback, timeline, decisions, offers. Mock tree deleted. |
| P20–P22 candidate side | Real (B05) | Extended only: offers + information requests in P22, interview/offer sync from shared records. No redesign. |
| Organizations API | B05 foundation: create, me/list, public company, get/patch, direct member add/patch/delete (owner/admin/recruiter/viewer), verification request + platform decision | Extended: 6 roles, permission-based policies, invitations (hashed single-use tokens), transfer, suspension, dashboard/analytics/audit, escalation guards. |
| Jobs API | B05: org create/list, patch, publication lifecycle, screening questions (draft-only), public catalogue | Extended: duplicate, preview (member), search/filter org jobs, department, job revisions, screening-question patch/reorder + sensitive-question validation, permission split create/publish/edit. |
| Applications API | B05: candidate drafts/submit/withdraw/timeline, org transition + interview scheduling foundation (owner/admin/recruiter), signed document download | Extended: pipeline stage machine synced to B05 status machine, candidate search/detail, bulk, notes/tags, evaluations, interview CRUD/participants/feedback, decisions, offers, information requests, audit. Drafts stay org-invisible. |
| Documents | B05 signed 5-minute download, owner or job-manage org member for submitted apps | Tightened to B06 permission matrix (viewer never; interviewer only team+document grant or participant; manager team jobs), preview disposition, download/preview audit. |
| Notifications | B03/B05 deduped in-app notifications | New actual events only (invitation accepted, stage change, interview, feedback submitted to scheduler, offer lifecycle, info request/response, assignment). No note/evaluation content in notifications. |

## Reuse decisions (no competing store)

- Same `Organization`/`OrganizationMember`/`Job`/`JobApplication`/
  `ApplicationSnapshot`/`ApplicationDocument`/`ApplicationInterview`/
  `Notification` models. B06 adds tenant-scoped recruitment models around
  them; PostgreSQL remains authoritative.
- Pipeline stages are a finer-grained internal layer mapped onto the B05
  candidate-visible status machine (see `pipeline-state-machine.md`).
  Candidate status is never set directly by stage config alone where that
  would lie (interview/offer/hired stages are gated by real records).
- B03 review engine is NOT reused for candidate evaluation: B03 verifies
  submitted work/evidence; B06 scorecards are hiring judgements by the
  hiring team. Evidence validity is read from B03/B04, never re-decided.
- Assessments: there is no separate assessment-taking engine in B06 scope.
  The "Technical Assessment" pipeline stage + evaluations cover assessment
  review; the P23 "Assessments" mock section becomes "Evaluations"
  (honest label, no simulated submissions).

## Mock removal

`features/hiring/data/hiring.mock.ts`,
`features/hiring/pipeline/data/pipeline.mock.ts`,
`features/hiring/candidate-review/data/candidate-review.mock.ts` and the
mock-driven component trees under `features/hiring/**` are deleted; the
three page components are rebuilt on `features/hiring/recruitment.api.ts`
(TanStack Query server state, Zustand only for UI section/tab state where
needed, URL state for org/job selection). No sample fallback for signed-in
users; guests see a sign-in state; users with no organization see a real
create-organization empty state.
