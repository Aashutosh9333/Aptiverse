# B14 Implementation Plan — Institutions / Cohorts / Academic Operations

## Goal and outcome
Add multi-tenant academic operations (institutions, departments, programs, terms, cohorts, curriculum, assignments, submissions, grading, attendance, calendar, discussions, completion, analytics) on top of the B00–B12 platform, without forking identity, organizations, community, messaging, notifications, or audit. Outcome: **COMPLETE WITH MINOR ISSUES** (build-only; full regression deferred to B18). See `completion-report.md`.

## Sequence followed
1. **Reuse audit first** (`model-reuse-audit.md`): institution = `Organization` + capability flags + `InstitutionProfile`; tenant truth stays `OrganizationMember`.
2. **Pure domain core** (`apps/api/src/modules/institutions/core.ts`): 11 roles, permission matrix, cohort/assignment/grade/attendance vocabularies, grade + attendance calculation, submission-window decision, bulk CSV parsing/validation, ICS export. No DB, no authorization lookups — unit-testable in isolation.
3. **Service layer** (`service.ts`): scope enforcement (which department/program/cohort a grant covers), DTOs, audit + notification helpers.
4. **Routes** (`routes.ts`): 108 operations / 78 paths under `/api/v1`, session-cookie `requireAuth`, bare named-key JSON, `{ success:false, error, message }` errors.
5. **Schema + migration**: 21 new models (217 → 238), additive migration `20261228000000_b14_institutions`, fresh deploy verified.
6. **Seed**: 2 fictional demo institutions, 20 fictional users across 11 roles, 3 cohorts, grades/attendance/completion; seed run twice (idempotent) PASS.
7. **Frontend wiring (P37/P38)**: real API for authenticated users; guests see a labelled demo preview; no sample-data fallback when authenticated; mock data only from demo seed.
8. **Docs**: this folder (33 files including the pre-existing mapping + audit).

## Explicit non-goals / deferrals
- Research data/endpoints: gated `B13_NOT_BUILT` until B13 lands; wiring after B13.
- Email delivery, OAuth, background worker: not configured (invitations are link-only).
- Surfaces with no backend contract (projects/teams, quiz-assessment UI, reviews, career/placements/skills, support plans): gated empty states, never simulated data.
- Production deployment, multi-instance operation, local-filesystem replacement: out of scope.
- Full cross-module regression: deferred to B18 by plan, not silently skipped.
