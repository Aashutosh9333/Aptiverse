# B06 Completion Report — Recruitment / Hiring / ATS

**Verdict: COMPLETE WITH MINOR ISSUES** (production limitations below are
operator/infrastructure items, not missing B06 scope).
Date: 24 Dec 2026. Prerequisites B00–B05 COMPLETE WITH MINOR ISSUES were
reused as-is: B05 organization/job/application domain and state machine,
B00 route/service/Zod/error/transaction standard.

Layers: backend ~100% of B06 scope; frontend P23/P24/P25 + P22 sync real
(mock trees deleted); docs/OpenAPI/contracts complete; production
readiness limited by document storage adapter, email/calendar absence and
single-instance rate limiting (all disclosed, none claimed).

Counts: models 84 → 103 (+19); unit 84 → 95/95; integration 95 → 109/109;
e2e 34 → 40/40; OpenAPI 206/249 → 265 paths/323 operations (+74 ops);
lint clean; typecheck 8/8; prisma validate valid; migrate status up to
date (8 migrations); solo web production build passes; seed ×2 idempotent.

## Checklist B06.01–B06.34

| # | Item | Status | Evidence |
|---|---|---|---|
| 01 | Audit P23–P25 + B05 → mapping | Done | `frontend-backend-mapping.md` |
| 02 | Multi-tenant org/invitations/removal/suspension/verification, centralized policies | Done | organizations module + `recruitment/core.ts`; integration isolation/suspension tests |
| 03 | RBAC six roles, matrix, no escalation, last owner, transfer | Done | `permission-matrix.md`; unit matrix test; integration role tests |
| 04 | DB models (19) justified, FK/uniques/indexes/UTC | Done | migration `20261224600000_b06_recruitment_ats`; `database-design.md` |
| 05 | Org API + secure invitations | Done | hash-only, recipient-bound, expiry, single-use, resend revokes; integration |
| 06 | Dashboard actual metrics/ranges | Done | dashboard endpoint; integration + e2e |
| 07 | Job management incl. duplicate/preview/revisions | Done | jobs module; duplicate copies zero candidates (integration) |
| 08 | Requirements/screening CRUD/order/version/no sensitive | Done | patch/reorder/version; protected-term rejection tested |
| 09 | Hiring teams assign/remove/workload/revocation | Done | team endpoints; limited-scope integration tests |
| 10 | Pipeline stages/config/history/visibility | Done | `pipeline-state-machine.md`; append-only histories |
| 11 | Pipeline API drag-drop/concurrency/rollback/accessible/mobile | Done | P24 optimistic + select; stale 409 integration; e2e move + mobile |
| 12 | Candidate search/filter/pagination/no protected sorting | Done | candidates endpoint; trigram indexes; skill-filter note |
| 13 | Bulk/export bounded/per-item/minimal PII | Done | bulk max 50, export max 200 audited; integration |
| 14 | Candidate review snapshot vs current/evidence | Done | P25; live revocation flagged; viewer summary-only |
| 15 | Secure resume viewer | Done | signed links, PDF preview CSP/nosniff/no-store, audit; prod storage limit disclosed |
| 16 | Evaluations scorecards draft/submitted/no auto | Done | criteria/results; immutability + no-auto-decision integration |
| 17 | Notes/tags privacy/protected tags | Done | team/private author rules; integration |
| 18 | Interviews CRUD/conflicts/tz/candidate sync | Done | interviews module; no calendar/fake links |
| 19 | Interview feedback private/immutable | Done | draft author-only, submitted immutable, candidate-blind |
| 20 | Human decisions with reasons/confirm/concurrency | Done | decision endpoint; reject confirm+reason; never auto |
| 21 | Offers lifecycle/revisions/approval/expiry | Done | offers module; acceptance ≠ hiring; no e-signature claim |
| 22 | Notifications actual events/dedupe/no leakage | Done | deduped notify helpers; content-free team notices |
| 23 | Analytics actual/definitions/denominators | Done | `analytics-definitions.md`; null rates, no fabrication |
| 24 | Audit append-only/sanitized/restricted | Done | DB trigger; owner/admin list; integration trigger test |
| 25 | Demo seed fictional/idempotent/no fabricated candidates | Done | seed ×2; demo applications/offers = 0 |
| 26 | Modules per B00 | Done | extended organizations/jobs/applications; new recruitment/interviews/offers |
| 27 | P23 real frontend | Done | org switch/dashboard/jobs/team/interviews/evaluations/offers/analytics/profile/settings; e2e |
| 28 | P24 real Kanban | Done | counts/drag/accessible move/search/filter/sort/pagination/bulk/tags/team/analytics; e2e |
| 29 | P25 real candidate review | Done | snapshot/resume/evidence/answers/scorecard/notes/interview/feedback/timeline/decisions/offers; e2e |
| 30 | Candidate sync P20–P22 | Done | P22 offers + information requests; shared state machine; e2e |
| 31 | Security/privacy/perf | Done | `security-and-privacy.md`; isolation/document/concurrency tests |
| 32 | B07 contract (no messaging build) | Done | contract below |
| 33 | Tests unit/integration/security/concurrency/e2e/regression | Done | 95/109/40; `testing-report.md` |
| 34 | Docs/OpenAPI/contracts/ER/dictionary/B05 notes | Done | 20 B06 docs; OpenAPI 265/323; contracts builders+ENDPOINTS |

## B07 contract (messaging — not built in B06)

Participants derive from organization membership + hiring-team assignment +
candidate application ownership; a conversation must reference
organizationId + applicationId (or jobId) and re-check scope on every
read/write with the same `requireOrgContext`/`requireApplicationAccess`
policies. Candidate consent: messaging opens only for submitted
applications; drafts/withdrawn/terminal states follow an explicit policy
decision in B07. Visibility: notes/evaluations/feedback/audit remain
org-internal and are never message content; candidate-visible messages are
a separate entity, not reused notes. Notifications reuse the deduped
notify helpers with content-free text + deep links. Retention: messages
inherit the operator retention policy decision flagged in
`security-and-privacy.md`; audit records existence/metadata only, never
message bodies by default. No B06 table pre-creates message storage.

## Limitations (minor issues)

- Document storage remains the B04 local-FS adapter seam; production
  needs persistent/object storage + malware scanning.
- Invitation email delivery not configured: secure link returned to the
  inviter once; never claimed sent. Same for job alerts.
- No external calendar integration; meeting URLs are recruiter-supplied.
- No e-signature; offer acceptance records the in-app response only.
- No assessment-taking engine; Technical Assessment is a pipeline stage
  reviewed via Evaluations.
- Rate limiting is in-memory/single-instance by default.
- E2E is network-fulfilled (B01–B05 pattern); live API is covered by
  integration tests against real PostgreSQL.
- Candidate-data retention/deletion policy is an operator decision; no
  legal compliance claim.

## B07 readiness

Ready: tenant policies, permission matrix, application/org scoping,
notification dedupe and audit model are the exact seams B07 messaging
needs (contract above). P23–P25/P22 are real-data surfaces B07 can link
into without mock removal work.
