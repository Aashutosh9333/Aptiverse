# B02 Implementation Plan — Project Management & Workspace (P15/P16)

Prereqs: B00 conventions, B01 complete-with-minor (FTS registry, activity,
29 models, OpenAPI 53 paths). PostgreSQL authoritative; non-destructive
additive migration; TanStack Query server state; Zustand only for guest/UI
state; no silent sample fallback for signed-in users; no paid services.

1. **Audit** → `frontend-backend-mapping.md` (done first).
2. **Schema** (+12 models, 3 additive alterations to Submission /
   SubmissionRevision / SkillEvidence): stable slug ids for catalogue
   content, composite PKs for saved/progress, check constraints, indexes,
   generated FTS vector on Project. Migration generated with
   `prisma migrate diff --from-migrations … --shadow-database-url <throwaway>`
   (never the test DB as shadow — B01 reset incident), FTS/check SQL appended
   by hand, applied with `migrate deploy` to the test DB.
3. **Seed**: the 9 sample catalogue projects become reference content
   (idempotent upserts, stable ids, authored milestones/tasks/skills/
   requirements/architecture/resources). No demo enrollments/progress —
   user state is never seeded. Personal-project template in code.
4. **API module** `apps/api/src/modules/projects/` — `routes.ts` (thin),
   `service.ts` (catalogue/progress/readiness/recommendations/coach pure +
   query logic), `review-adapter.ts` (submission eligibility, revision
   creation, decision side-effects boundary for B03), `catalogue-seed-data.ts`
   (reference content consumed by `prisma/seed.ts`). No empty layers.
5. **Catalogue**: list/detail/milestones/resources/categories/
   recommendations, save/unsave, saved list; guest-first published-only,
   personal tabs auth-gated; register `project` in B01 search (FTS branch,
   suggestions, categories, P13 Projects tab enabled).
6. **Enrollment/workspace**: enroll (duplicate-safe, initial progress),
   my-projects list/detail aggregate, PATCH transitions + URLs, personal
   project creation, task-progress PATCH, workspace items CRUD, repository
   connect/disconnect, activity timeline, coach.
7. **Submission**: readiness/eligibility, immutable revisions through the
   adapter into the existing Submission/Revision/Feedback/Evidence engine;
   reviewer decision endpoint extended only at the adapter boundary
   (enrollment verified/completed, evidence project link, notification,
   activity) inside the same transaction.
8. **Activity/achievements**: new project event types; two deterministic
   achievements (first project, first project submission) — markers, not
   evidence. Analytics overview counts project submissions/evidence via the
   shared tables automatically.
9. **Contracts**: `@aptiverse/api-contracts` routes/endpoints,
   `@aptiverse/types` project + search types, `@aptiverse/validation`
   project schemas, OpenAPI + api-reference same change.
10. **Frontend P15/P16**: TanStack Query + invalidation, guest states
    labelled, mock files deleted, components/tokens/responsive/dark kept.
11. **Tests**: unit (progress/readiness/recommendation/transitions/URL),
    integration (catalogue→enroll→progress→submit→review→evidence journey,
    ownership, duplicate-safety, search registration), e2e (P15/P16 guest +
    signed-in fulfilled-API, responsive/dark, no sample text), P01–P14
    regression via existing suites. Final build solo (turbo build once).
12. **Docs**: this folder (mapping, plan, architecture, database-design+ER,
    seed-migration-report, api-reference, business-rules,
    authorization-policy, testing-report, completion-report, README) +
    `docs/database` ER/dictionary refresh + root README state line.
