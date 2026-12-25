# B06 Architecture — Recruitment / Hiring / ATS

Builds on B00 standard (route → middleware → thin handler → service/core →
Prisma, Zod, typed errors, ownership-scoped queries, transactions, P2002→409)
and the B05 organization/job/application domain + state machine. PostgreSQL
is authoritative; no mock fallback for signed-in users anywhere in P23–P25.

## Modules

| Module | Responsibility |
|---|---|
| `organizations` (extended) | Org CRUD, members, invitations, ownership transfer, permissions, platform suspension/verification |
| `jobs` (extended) | Job CRUD/publication (create vs publish split), department, duplicate, preview, revisions, screening-question patch/reorder/version, scope-filtered org job list with counts |
| `applications` (extended) | Candidate drafts/submission/snapshot/documents; submission/withdrawal sync pipeline stage + team notifications; B05 org transition rerouted through B06 gates; signed document preview/download |
| `recruitment` (new) | `core.ts` centralized policies + pipeline + audit + notifications; `routes.ts` dashboard/analytics/pipeline/candidates/bulk/export/detail/move/decision/assign/notes/tags/criteria/evaluations/team/activity/audit |
| `interviews` (new) | Scheduling CRUD, participants, conflicts, feedback, history |
| `offers` (new) | Offer lifecycle/revisions/approval, candidate offer + information-request sync, confirm-hiring |

## Centralized policies (`recruitment/core.ts`)

`requireOrgContext` (active membership or 404), `requirePermission`,
`requireOrgWritable` (suspended org read-only), `requireJobScope`,
`visibleJobIds`, `loadOrgApplication`, `requireApplicationAccess`,
`canViewApplicationDocuments`, `moveApplicationStage` (single gated stage
transition used by move/decision/bulk/B05 transition/interview sync/offer
send/withdraw/confirm-hiring), `ensurePipeline`/`ensureCriteria` (lazy,
idempotent), audit + team-notification helpers, protected-term screening.

Frontend organization IDs are never trusted: every handler re-derives the
caller's active membership and job/application scope server-side.

## Frontend

P23 `/hire`, P24 `/hire/jobs/[jobId]`, P25 `/hire/applications/[applicationId]`
are real TanStack Query pages (`features/hiring/recruitment.api.ts` +
`recruitment-ui.tsx`); all mock data/component trees were deleted. P22 gained
offers + information-request panels. Guests see sign-in state; signed-in
users without an organization see a create-organization empty state. No
fictional counts/candidates. Drag-and-drop is optimistic with rollback and
mirrored by an accessible move select. Zustand remains guest/UI state only.

## Non-goals

No assessment-taking engine (Technical Assessment is a pipeline stage;
Evaluations cover review), no external calendar, no generated meeting links,
no e-signature, no email delivery claim (invitation link returned to
inviter), no auto-reject/auto-shortlist/auto-advance, no messaging (B07).
