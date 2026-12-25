# B01 Implementation Plan (executed 24 Dec 2026)
1. Audit P13/P14 + models → frontend-backend-mapping.md.
2. DB: 5 new models + generated tsvector/GIN/trigram migration (non-destructive).
3. Search service (FTS union, discriminated types, extension registry) + routes
   (search/suggestions/trending/categories/history) with optionalAuth + search rate limit.
4. Activity recording inside phase2 transactions + achievements evaluation + backfill in seed.
5. Analytics + goals modules (bounded ranges, tz streaks, server goal progress).
6. Frontend P13/P14 on TanStack Query; delete both mock data files; guest/error/empty states.
7. Shared types/validation/contracts, OpenAPI + api-reference, ER + dictionary.
8. Unit + integration + e2e; solo typecheck/lint/build; EXPLAIN ANALYZE evidence.
Out of scope (labelled in UI): Projects/Jobs search, saved-search alerts backend,
measured learning-time sessions.
