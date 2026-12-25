# B18 Phase 2 — Architecture Optimization

## Current shape (verified from tree)

- pnpm/Turbo monorepo: `apps/web` (Next 15, single-origin rewrite proxy to
  API), `apps/api` (Express 5 modular monolith, 56 module folders),
  `apps/runner` (execution queue worker, separate process), 6 workspace
  packages (`api-contracts`, `config`, `database`, `types`, `ui`,
  `validation`).
- PostgreSQL is authoritative; Prisma singleton (lazy proxy) in
  `apps/api/src/lib/db.ts`; Better Auth 1.7.31 (exact pin) shares the same
  Prisma client — no second pool from auth.
- Realtime: Socket.IO on the API HTTP server (B07), single-instance;
  REST remains authoritative.
- Execution: API → PG queue → `apps/runner` → isolated provider (gated off).

## Findings

### Fixed / improved in part 1
1. **Runner imports API internals across app boundary**
   (`apps/runner/src/index.ts` imports
   `../../api/src/modules/practice/service.js`). Works via tsx, but couples
   the worker to the API source tree and its env parsing. Documented as
   accepted-for-now; the clean fix (extract queue/provider into
   `packages/execution` or similar) is part-2/3 refactoring — do not do it
   silently inside a hardening part.
2. **Legacy Phase-1 surfaces still mounted beside real ones** (seed
   catalogue `paths/topics/resources`, in-memory `workspaces` notes).
   Part 1 labelled seed responses (`source: "seed-catalogue"`), made
   enrollment real, and locked notes down; full removal/migration of these
   legacy routes is an open product decision (phase-05).

### Open (ranked)
1. **Single-instance assumptions everywhere** (must be explicit before any
   multi-instance deploy): in-memory rate limiter, ban/lifecycle caches,
   Socket.IO without adapter, local-FS media/exports, in-memory legacy
   notes. Scaling past one API instance needs Redis (or equivalent) for
   limiter + socket adapter + shared cache invalidation. Free-tier
   single-instance hosting is consistent with this today — say so in
   deployment docs (part 2/3) rather than discovering it in production.
2. **API typecheck OOMs at default Node heap** (2 GB) in this sandbox;
   passes with `--max-old-space-size=4096` (~49 s). CI runners with small
   memory will hit this. Options: raise heap in CI/typecheck script, split
   `tsc` per package via Turbo (already the script shape), or reduce
   whole-program type surface (289-model Prisma client types are the bulk).
   At minimum, document the heap requirement where CI is defined.
3. **Module size concentration**: `institutions/routes.ts` (6,022 lines)
   and four other >2,200-line modules mix routing, validation, DTOs and
   business rules. The B12–B16 pattern (core/service/routes) exists but was
   not applied uniformly. Split opportunistically when touching, not as a
   big-bang refactor.
4. **Workspace packages ship TS source** (`main: src/index.ts`, Next
   `transpilePackages`). Fine for this monorepo; it means package
   boundaries are compile-time only and `packages/database`/`ui` are thin
   (106/58 lines) — verify they earn their boundary or fold them in
   (phase-03).
5. **No background worker/scheduler** beyond the execution runner:
   scheduled publishing, export expiry, deletion-grace processing,
   session/OTP cleanup, notification digests are operator-processed or
   lazy-on-read. Each module documents its own case; B18 part 2/3 should
   consolidate the list into one operations runbook with owners.
6. **Env parsing is import-time** (`config/env.ts` parses on import):
   any module importing env fails fast — good — but it also means the
   runner and tests inherit API env requirements. Acceptable; noted for
   the runner-extraction decision above.

## Boundaries that held up under audit

- Identity only from Better Auth session; client-supplied ids/roles never
  trusted (`middleware/auth.ts`).
- Untrusted code never executes in API/web process — no
  `eval`/`Function`/`vm`/`child_process` in API source (the single grep hit
  is the provider's own warning comment).
- AI boundary: no provider keys, no fabricated output paths (phase-13).
- Money/evidence-style invariants (dedupe keys, append-only audit,
  optimistic-concurrency revisions) are consistently modelled in schema.
