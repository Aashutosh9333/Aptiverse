# B06 Implementation Plan — Recruitment / Hiring / ATS

Standard: B00 module-development-standard (route → middleware → thin
handler → service/core → Prisma, Zod, typed errors, transactions,
unique-constraint race backstops, OpenAPI + contracts in same change,
integration tests on real PostgreSQL).

## Modules

- `apps/api/src/modules/recruitment/core.ts` — permission matrix + policies
  (centralized tenant authorization), pipeline stage definitions/mapping,
  audit + notification helpers, DTOs, sensitive-content validation.
- `apps/api/src/modules/recruitment/routes.ts` — pipeline/candidates/bulk/
  notes/tags/evaluations/decisions/dashboard/analytics/audit/export.
- `apps/api/src/modules/interviews/routes.ts` — interview CRUD/participants/
  feedback (extends `ApplicationInterview`).
- `apps/api/src/modules/offers/routes.ts` — offer lifecycle + candidate
  offer endpoints + information requests.
- Extended in place: `organizations/routes.ts` (invitations, transfer,
  suspension, member guards), `jobs/routes.ts` + `jobs/core.ts` (roles,
  duplicate/preview/revisions/screening patch), `applications/routes.ts`
  (document policy, org transition/interview foundation on B06 policies,
  candidate offer/info sync reads where candidate-owned).

## Order of work

1. Audit + mapping (this folder). 2. Schema + additive migration (shadow
throwaway DB for diff; never test DB as shadow). 3. Permission core +
unit tests. 4. Org/invitation/job extensions. 5. Pipeline/candidate/
evaluation/note/tag/bulk/dashboard/analytics. 6. Interviews/offers/
decisions/info requests. 7. Seed extension (demo pipeline/criteria only,
no fabricated candidates/decisions). 8. Frontend P23/P24/P25 + P22 sync,
mock deletion. 9. OpenAPI/contracts/ER/dictionary/docs. 10. Unit +
integration + e2e, lint/typecheck/Prisma validate/solo build, seed ×2.

## Non-goals (explicit)

No auto-reject/auto-shortlist/ranking by protected attributes, no paid
services, no external calendar/email claims (invitation link returned to
inviter; email delivery only if a provider is configured later), no
e-signature claim, no messaging build (B07 contract only), no assessment
taking engine, no candidate browsing beyond submitted applications to the
organization's own jobs.
