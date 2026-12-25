# B14 Completion Report — Institutions / Cohorts / Academic Operations

## Verdict: COMPLETE WITH MINOR ISSUES
Build-only completion. Full cross-module regression is deferred to **B18** by plan. B14 is not production-deployed and must not be described as such.

## What was built
Multi-tenant academic operations on the existing platform: institution = `Organization` + capability flags + `InstitutionProfile`; departments/programs/terms/cohorts with a guarded cohort state machine; scoped RBAC (11 roles; 43 `institution.*` permissions defined in `core.ts` — see discrepancy note); membership + hashed single-use link-only invitations; bulk enrollment as invitations only; curriculum assignment by catalogue reference with title snapshots; assignments/submissions with immutable revisions and late policies; grading with released-only student visibility, weighted gradebook math (ungraded ≠ zero, missing-zero only by policy past due), append-only grade revisions; attendance `(P + 0.5L)/(P + A + L)` with excused excluded and no inference; merged academic calendar + ICS; cohort-private discussions excluded from public feed/search; cohort announcements; completion records with requirements snapshots; analytics/reports with definitions + small-group flags; tenant audit on the hash-chained platform log. Frontend P37/P38 wired to the real API; guests get a labelled demo preview; authenticated users get no sample-data fallback; mock data only from demo seed.

## Numbers
- Models: +21 → **238** total. Migration `20261228000000_b14_institutions`, additive, fresh deploy PASS.
- API: **108 operations / 78 paths** (OpenAPI platform total 662 paths / 809 operations; pre-existing duplicate `/notifications` key noted, not B14's; 501 stubs remain platform-wide).
- Seed: 2 fictional demo institutions, 20 fictional users across 11 roles, 3 cohorts, grades/attendance/completion; seed ×2 PASS.

## Checks actually run
`prisma validate` PASS; `prisma generate` PASS; fresh migration deploy PASS; API typecheck PASS; web typecheck PASS; ESLint (education) PASS; unit **27/27**; integration **16/16**; seed idempotency PASS. Full regression **not run** — deferred to B18.

## Minor issues / discrepancies
- Permission count: builder summary said 41 `institution.*` permissions; `core.ts` defines **43**. Code is authoritative; summary/docs counts to be reconciled.
- Pre-existing duplicate `/notifications` key in OpenAPI (platform total counts include it).

## Limitations (explicit)
- **Research gated**: B13 not built at doc time; `GET /institutions/:orgId/research` → `B13_NOT_BUILT`. B13 builds next; B14 research wiring + doc updates follow it. `RESEARCH_COORDINATOR` role exists for staffing only.
- Surfaces with no backend contract render gated empty states: projects/teams, quiz-assessment UI, reviews, career/placements/skills, support plans.
- Institution announcements are cohort-scoped only (no institution-wide broadcast).
- Some institution settings fields are partial in the frontend.
- Curriculum/resource assignment requires an existing catalogue `refId` (no external-link items).
- Cohort conversation participants do not auto-sync with later roster changes.
- Email unconfigured (invitations link-only), no OAuth, no background worker, local-filesystem storage, single-instance assumption, not production/deployed.
- No minor-safeguarding design — institutions serving minors are gated until it exists (see `student-data-governance.md`).
- Verification ≠ accreditation; completion records are institution-issued platform records, not accredited credentials.

## Readiness
- **B13 (research)**: ready to build next; B14 provides the role, capability flag, and gated surface to wire into. Research integration + this report must be updated after B13 wiring.
- **B15**: B14 imposes no blocker; tenant/authorization patterns here (context load → scoped permission → 404/403) are the template to follow. Carry forward: permission-count reconciliation, institution-wide announcements, settings-field completion, and the minors safeguarding gate before any real institution onboarding.

## Post-B13 wiring note (B13 build)
The research gate above is superseded: B13 landed (migration
`20261229000000_b13_research`), `GET /institutions/:orgId/research` now
returns `available: true` with institution/department/cohort scoped
B13 collections, `institution.research.manage` was added (granted to
`RESEARCH_COORDINATOR`; owner/admin via ALL), and
`research-integration.md` documents the wired contract. Verified by
B13 integration tests (institution + cohort collection visibility,
outsider 404, student cannot manage).
