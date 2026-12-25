# B03 — Implementation Plan (executed)

1. Audit B00–B02 + P10/P11/P12/P14/P16/P17 surfaces.
2. Schema: +10 models (51 total), additive migration with check constraints,
   partial unique active assignment, rubric v1 seed data, backfill of cycles
   for pre-B03 submissions + evidence/feedback links. Throwaway shadow DB for
   `migrate diff`; spurious generated-tsvector drops stripped (B01 objects
   are migration-owned).
3. Engine: `modules/reviews/` — `rubrics.ts` (defs + deterministic scoring),
   `core.ts` (provisioning, cycle creation, audit, deduped notifications),
   `adapters.ts` (contribution/project), `service.ts` (queue, assignment,
   draft, decision, analytics), `routes.ts` (thin handlers, Zod, rate limits).
4. Integrate cycle creation into contribution + project revision transactions;
   remove phase2 decision/assigned handlers (served by reviews module with
   preserved contracts); published-only feedback on every read path.
5. Seed rubrics idempotently; demo accounts unchanged (opt-in, env password).
6. Frontend P17/P11 real (TanStack), P10/P12/P14/P16 required integration.
7. Contracts (`@aptiverse/api-contracts`), OpenAPI 76→105 paths / 89→120 ops,
   api-reference, ER/data-dictionary, B03 docs.
8. Tests: unit scoring/state, integration A–H (concurrency, self-review,
   draft privacy, exactly-once, stale cycle, capacity/cancel/reject, project
   adapter), e2e P17/P11 states + responsive/dark; full regression.
