# B00 Implementation Plan

Slices (disjoint file ownership, integrated by coordinator):
- A. API core: env config (Zod), logger+request-id, typed errors + central middleware, rate limiter, security middleware, authz helpers, app.ts/server.ts split, phase2 routes hardened (atomic note revision, claim/evidence race → 409, pagination on list endpoints additive), auth.ts prod-safe origins/OTP, db lifecycle. Preserve `{error:CODE}` + additive `success/requestId/details`.
- B. Database: schema indexes/constraints (non-destructive migration SQL), ER diagram + data dictionary, seed demo-account gating (dev-only, explicit env), seed idempotency proof.
- C. Shared packages: types (API contracts/pagination/errors/roles), validation (pagination/search/shared schemas, Zod-version-safe), config (constants + tsconfig base), api-contracts (endpoint constants), ui (cn + truly shared primitives only if used), database (server-only Prisma lifecycle re-export contract — or document removal). Wire workspace deps where actually imported.
- D. Tests+CI: isolated test DB, integration suite via real HTTP against app (auth/authz/integrity/workflows/rate-limit/errors), unskip/replace gated tests, CI Postgres service + frozen install + prisma validate/generate, root scripts.
- E. OpenAPI + frontend client: openapi.yaml for real APIs only, api-reference update, remove dead api-client, typed errors in lib/api.ts, session-expiry handling, Swagger UI dev-only (static, no new dep if possible).
- Coordinator: integration, solo verification (typecheck/lint/unit/integration/build/e2e attempt), B00 docs, README update, final report.

Order: audit (done) → A+B+C parallel → D+E → verification → docs/report. No B01.

## Priority (user scope table, 24 Dec 2026)
- **Critical (first/deepest):** B00.01 audit, B00.02 database, B00.03 env, B00.06 errors, B00.07 auth, B00.08 authorization, B00.09 security, B00.10 rate limiting, B00.15 testing, B00.17 final verification.
- **High (required, sequenced after Critical foundations where dependencies allow):** B00.04 shared packages, B00.05 backend standardization, B00.11 logging/tracing, B00.12 OpenAPI, B00.13 demo data, B00.14 frontend API audit, B00.16 CI/CD.
Slice mapping: A = Critical 03/06/07/08/09/10 (+High 05/11 foundations), B = Critical 02 (+High 13 seed), C = High 04, D = Critical 15 (+High 16), E = High 12/14, coordinator = 01/17 + docs.
