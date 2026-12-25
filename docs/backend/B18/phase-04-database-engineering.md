# B18 Phase 4 — Database Engineering

## State (measured)

- 289 models, 6,384-line `schema.prisma`, 18 migrations (Phase 2 +
  B00–B16) + 1 new additive B18 migration.
- 423 `@@index`, 104 `@@unique`, 186 field `@unique`, 620 relations.
  26 models have no `@@index`/`@@unique` — mostly 1:1 preference/profile
  rows keyed by unique `userId`, lookup tables (Technology, Skill, tags),
  and Better Auth's `User` (email is `@unique`). No obvious missing-index
  emergency in that list; verify per-query with EXPLAIN (below).
- No destructive migration in B18 part 1. The one schema change is an
  additive index; no column/table drops, no data rewrites.

## Fixed in part 1

1. **Execution lease-reclaim index.** New reclaim scan
   (`status='RUNNING' AND leaseExpiresAt < now`, ordered by expiry) gets
   `@@index([status, leaseExpiresAt])` on `ExecutionJob` + migration
   `20270101000000_b18_execution_lease_index` (plain `CREATE INDEX`;
   on a large production table prefer `CREATE INDEX CONCURRENTLY` in a
   hand-edited migration — table is empty until execution is enabled, so
   plain create is safe now).
2. **Unbounded list queries capped** where part 1 touched code:
   practice templates/problems `take: 200`, query-string lengths capped.
   (Broader audit below.)

## Open (ranked)

1. **EXPLAIN verification not done — no live DB used in part 1.** Do not
   quote query plans or timings. Coordinator/part-2 should EXPLAIN at
   least: search (tsvector GIN), notifications list, messaging thread
   list, community feed, admin users list, practice session list,
   execution queue claim/reclaim, institution/cohort member lists.
   Seed-scale data will not prove production plans; use realistic row
   counts or `pg_stat_statements` once staging exists.
2. **`findMany` without `take` heuristic: 296 of 622 call sites** have no
   `take:` within the call (static heuristic — many are bounded by
   `where` on a parent id, `distinct`, or are admin/export paths with
   their own caps like `ROW_CAP`/`MAX_ROWS`). This needs a per-module
   pass, prioritising public/optional-auth list endpoints. Known caps
   already present: `take: 50/100/200/500` are the common values;
   `take: 1000/2000/5000` exist in export/admin paths — confirm each is
   intentional and streamed/capped by response size.
3. **N+1 patterns**: session-question creation loops, evaluation criterion
   upserts (small N), and similar per-row writes exist. Prisma `include`
   is used well for reads. Fix opportunistically with `createMany`/
   transactions when touching; measure before refactoring.
4. **Connection pooling**: Prisma default pool sizing; no
   `connection_limit`/`pool_timeout`/`pgbouncer` guidance in env examples.
   Before deploying behind a pooler (Neon/Supabase-style), document:
   pooled URL for the API, direct URL for migrations, and pool size vs
   instance count. The runner is a second pool consumer — count it.
5. **Retention/cleanup jobs missing** (operator/lazy today): expired
   sessions/OTP rows, data-export files past TTL, deletion-grace purge,
   stale execution jobs (now reclaimed by runner), search-history
   retention. Consolidate into the operations runbook (phase-02).
6. **Migration naming dates run ahead of the calendar** (B12–B16 use
   2026-12-27…31, B18 uses 2027-01-01) to preserve ordering. Harmless,
   but keep the convention explicit so future migrations sort correctly.
7. **`prisma validate` could not run in this sandbox** (engine download
   reset). Coordinator must run `pnpm db:validate` + `db:generate` and a
   fresh `migrate deploy` + seed ×2 before the regression gate.
