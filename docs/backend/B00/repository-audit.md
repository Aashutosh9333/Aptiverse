# B00.01 Repository Audit — Baseline (24 Dec 2026, before B00 changes)

Verified independently by inspection, not taken from the status report.

## Baseline facts
- Monorepo: pnpm 10.12.1 + Turborepo; `apps/web` (Next 15.5, React 19, TS, Tailwind 4, Tiptap 3, Monaco, Zustand 5, TanStack Query 5, Zod 3), `apps/api` (Express 5.1, Prisma 6.19, Better Auth **exact 1.7.31**, Zod 4), 6 packages.
- Web source files: 2,927. API source files: 203 (incl. 29 stub modules). Prisma models: 24. Routes: 43 page routes / 40 screens.
- Real API: `apps/api/src/modules/phase2/routes.ts` (295 lines, 33 route registrations incl. health/db) + Better Auth handler `/api/auth/*`. Remaining 29 modules are 501 stubs (86 stub handlers) mounted after phase2 — future domains, not implemented, must not be documented as real.
- Auth: email/password (min 8), anonymous, email-OTP (dev console only), Google/GitHub env-gated. Role additionalField `input:false` (not user-settable — good). Trusted origins include localhost:3000/3100/3105 always (dev origins leak into prod config — fix in B00).
- DB: 1 migration (`20261224022837_phase2_init`). Unique constraints present for enrollment, topic progress, claim, revision (submission+n), evidence (submissionId), saved/bookmark/collection-item composite PKs. Gaps: missing indexes (Submission reviewer/status, TaskClaim status, ResourceSubmission user/status, Collection userId, ReviewFeedback submissionId, SkillEvidence taskId, Account provider+accountId unique), `ReviewFeedback.authorId` has no FK, `Submission.reviewer` delete behavior implicit, no `updatedAt` on several models, status fields are free strings.
- Env: no validation; `process.env` read ad hoc; `.env.example` files contain placeholder-like local values only (checked: no real secrets). Root `.env.example` duplicates API vars. Compose files: two (`docker-compose.yml` port 5433, `compose.yaml` port 5432) with local-only default passwords — duplication/confusion risk.
- Packages: all 6 (`types`, `validation`, `config`, `ui`, `database`, `api-contracts`) are empty `export {}` shells, unreferenced by apps.
- API entry: single `src/index.ts` creates app + listens (not testable without listener); helmet + CORS single origin + 1mb JSON; no rate limiting, no request IDs, `console.error` logging, error shape `{error: CODE}` (frontend `lib/api.ts` depends on `data.error` string), no central error middleware (malformed JSON → Express default HTML), no graceful shutdown, Prisma client instantiated twice (lib/db + auth), no disconnect handling.
- Frontend API: central `lib/api.ts` (same-origin, credentials include, throws `Error(data.error)`); dead `lib/api-client.ts` (direct localhost:4000, unused — remove). TanStack Query provider exists, used in AuthPanel only. Dual-mode mock store syncs write-through when signed in.
- Tests: unit 4 pass; 2 skipped = `phase2-api.test.ts` gated on `PHASE2_API` env (integration, not unit). E2E: 1 Playwright spec (prototype-v1), webServer `next start -p 3100`, local chromium path hardcoded with existsSync fallback.
- CI: install `--no-frozen-lockfile` (lockfile exists — should be frozen), lint/typecheck/test/build; e2e job; no Postgres service, no Prisma validate/generate, no caching config beyond defaults.
- README is stale scaffold text ("UI components are placeholders… no auth") — contradicts reality; update in B00.
- Not a git repository in this workspace (no working-tree check possible; changes tracked by file inventory instead).
- Dependency notes: web Zod 3 vs api Zod 4 (shared validation package must pick compatible API subset); no supertest/pino/express-rate-limit installed — prefer zero/low new deps (in-house limiter/logger) to avoid lockfile churn offline.

## Risks ranked
1. No rate limiting on auth/quiz/claim/review (abuse, credential stuffing). 
2. Dev trusted origins + OTP console logging path must be prod-safe.
3. Error contract minimal; malformed JSON/Prisma errors leak defaults.
4. Claim race: check-then-create relies on TaskClaim unique (good) but unhandled P2002 → 500 instead of 409; submission ID from global count → race → P2002 500.
5. Note revision check-then-update race (optimistic lock not atomic).
6. No structured logging/request tracing; secrets could reach logs via error objects.
7. Empty shared packages; duplicated contracts between web/api.
8. CI not reproducible (unfrozen install), no DB integration gate.

## Preservation constraints
40 screens, DEVNOTES tokens, responsive/dark-light, P01–P12 workflows, `{error: CODE}` backward compatibility (additive fields only), Better Auth native contracts, no new P13–P40 domains, no destructive DB changes, PowerShell-compatible commands.
