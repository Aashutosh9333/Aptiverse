# B18 Repository Baseline (Part 1 of 3 — Phases 1–7, 12, 13)

Date: 25 Dec 2026. Scope of this part: repository audit, architecture,
code quality/tech debt, database engineering, API optimization,
auth/authz, application security, secure code execution boundary, AI
infrastructure boundary. **B17 AI remains SKIPPED by founder decision**
(next version). Full regression is deliberately NOT run here — the
coordinator runs it after B18 parts 2–3 (B18.66 gate, B18.67/68 verdicts).

## Measured baseline (counted from the tree, not copied from older docs)

| Metric | Before B18 part 1 | After part 1 |
|---|---|---|
| Files (excl. `node_modules`, `.turbo`) | 3,941 | +11 (10 B18 docs + 1 migration), −1 (duplicate compose) |
| TypeScript/TSX files | 725 `.ts` + 1,666 `.tsx` | unchanged count |
| API source files / web source files | 132 / 2,168 | unchanged |
| Prisma models | 289 (6,384-line schema, 0 enums — status fields are strings + DB CHECKs) | 289 (1 additive index) |
| Prisma indexes | 423 `@@index`, 104 `@@unique`, 186 `@unique`, 620 `@relation` | +1 index |
| Migrations | 18 SQL files (Phase 2 + B00–B16) | +1 additive (`20270101000000_b18_execution_lease_index`) |
| OpenAPI | **800 path entries / 973 operation entries, but only 798 unique paths / 971 unique operations** (duplicate YAML keys, see phase-05) | **798 paths / 971 operations** (duplicates removed) |
| Express route registrations | 992 `router.*` calls; 978 statically resolvable, 971 unique | 971 unique (dead duplicates removed) |
| Reachable 501 stubs | 40 registered, **6 dead/shadowed**, 2 AI | **32 reachable** (AI is now labelled 503) |
| TODO/FIXME | 62 hits in 44 files (25 web files start with a TODO header) | unchanged — classified in phase-03 |
| Tests present | ~595 `it/test` cases across unit/integration/e2e (counted, not run) | unchanged |
| Web routes | 41 `page.tsx` (40 screens P01–P40 + extras) | unchanged |
| Direct dependencies | 65 entries across 10 workspace `package.json` files; ~938 lockfile package entries (`pnpm-lock.yaml`, lockfile v9) | unchanged |

## B00–B17 classification matrix (code + doc proof)

Verdicts below are each module's own completion-report verdict, cross-checked
against the presence of its code/docs in tree. "Complete with minor issues"
is the modules' wording; B18 does not re-verify them (full regression is
the coordinator's end gate).

| Module | Docs | Own verdict | B18 part-1 note |
|---|---|---|---|
| B00 foundation/hardening | 11 | READY FOR B01 WITH MINOR ISSUES | Env/rate-limit/security baseline re-audited (phases 6–7) |
| B01 search/analytics | 12 | COMPLETE WITH MINOR ISSUES | — |
| B02 projects/workspace | 11 | COMPLETE WITH MINOR ISSUES | — |
| B03 review engine | 12 | COMPLETE WITH MINOR ISSUES | — |
| B04 portfolio/profiles | 15 | COMPLETE WITH MINOR ISSUES | `GET /p/:handle` stub remains (phase-03) |
| B05 jobs/applications | 15 | COMPLETE WITH MINOR ISSUES | — |
| B06 recruitment/ATS | 20 | COMPLETE WITH MINOR ISSUES | — |
| B07 messaging/inbox | 20 | COMPLETE WITH MINOR ISSUES (single-instance realtime, local-FS attachments) | — |
| B08 settings/privacy/security | 25 | COMPLETE WITH MINOR ISSUES (provider/scheduler limits) | Auth lifecycle re-audited (phase-06) |
| B09 curriculum studio | 27 | COMPLETE WITH MINOR ISSUES | `manage/*` stubs overlap B09 surface (phase-03) |
| B10 admin/RBAC/moderation | 35 | COMPLETE WITH MINOR ISSUES | RBAC matrix summary in phase-06 |
| B11 help/support/policies | 29 | COMPLETE WITH MINOR ISSUES | Policies are legally unreviewed drafts (unchanged) |
| B12 community | 31 | BUILT — full verification deferred | Weakest verification state; coordinator regression must cover it |
| B13 research | 29 | COMPLETE WITH MINOR ISSUES | Provider keys server-only (phase-07) |
| B14 institutions/cohorts | 33 | COMPLETE WITH MINOR ISSUES | Tenant scoping spot-checked (phase-06) |
| B15 career/resume | 31 | COMPLETE WITH MINOR ISSUES | AI coach is labelled simulation (phase-13) |
| B16 practice/coding | 48 | CORE COMPLETE; **SECURE EXECUTION INCOMPLETE / PRODUCTION-GATED** | Hardened but still gated (phase-12) |
| B17 AI engine | — | **SKIPPED by founder decision** | Boundary only (phase-13) |

## Headline findings fixed in part 1 (ranked)

1. **Critical — unauthenticated global notes CRUD**
   (`GET/POST/PATCH/DELETE /api/v1/workspaces/me/notes`): anyone could list,
   edit and delete all notes; unbounded in-memory Map. Now session-required,
   owner-scoped, capped, sanitized. (phase-06/07)
2. **High — fake enrollment success** (`POST /api/v1/paths/:slug/enrollments`
   returned `{enrolled:true}` unauthenticated, persisting nothing). Now
   authenticated, real duplicate-safe `Enrollment` write. (phase-05/06)
3. **High — web app sent no security headers.** Conservative header set added
   in `apps/web/next.config.ts`. (phase-07)
4. **Medium — OpenAPI duplicate YAML path keys** inflated 800/973; effective
   spec was 798/971. Deduplicated. (phase-05)
5. **Medium — 6 dead 501 stubs shadowed by real handlers** + 1 dead duplicate
   resources list handler. Removed; stub count now reflects reachable code.
6. **Medium — execution queue could strand jobs RUNNING forever** (no lease
   reclaim/heartbeat), provider responses unbounded, Piston had no
   memory/CPU limits, raw provider error text persisted. All hardened;
   execution itself remains gated off. (phase-12)
7. **Medium — duplicate compose files disagreed** (port/user/password) and
   neither matched `.env.example`; `docker compose up` quickstart was broken.
   One canonical `compose.yaml`, password via root `.env`. (phase-01/02)
8. **Low — env fail-fast gaps** (demo mode in prod, short auth secret in prod,
   execution provider without URL / http in prod), unbounded auth caches,
   optional-auth lifecycle gap, error-envelope detail spoofing, cache-control
   missing bearer clients, health endpoint env/version disclosure, logger
   free-text secret scrubbing, SSRF URL-check gaps. Fixed. (phases 6–7)

## Checks actually run in part 1

- API typecheck: `tsc --noEmit` in `apps/api` — **PASS** (needed
  `--max-old-space-size=4096`; default 2 GB heap OOMs — see phase-02).
- ESLint on all 15 touched TS files — **PASS** (exit 0).
- `prisma validate` — **could not complete in sandbox**: Prisma CLI tried to
  download its engine and the connection was reset (`ECONNRESET`), twice.
  Schema change is a single additive `@@index` + matching migration SQL;
  coordinator must run `pnpm db:validate` where engines are available.
- Dependency audit — **not run**: `pnpm` is not installed in this sandbox
  (`pnpm: command not found`) and no packages were installed for this part.
  Run `pnpm audit` in CI/locally (phase-03).
- Full regression / unit / integration / e2e — **not run**, per instructions.

## For parts 2–3 / coordinator

- P01–P40 dead-interaction audit: part 1 only did static greps (no
  `href="#"`, no no-op `onClick`, 25 TODO-header files classified). A real
  interaction pass needs the running app / e2e.
- EXPLAIN plans, pooling numbers, load/perf numbers: no live DB was used in
  part 1; do not quote any. Phase-04 lists the queries to EXPLAIN.
- SBOM: direct-dependency inventory is in phase-03; generating a CycloneDX
  SBOM in CI is a part-2/3 item.
- Final verdict (INCOMPLETE / ENGINEERING COMPLETE–INFRA BLOCKED / READY
  STAGING / LIMITED PILOT / FULL PRODUCTION) is the coordinator's B18.67/68
  call. Part-1 evidence supports at most "engineering complete–infra
  blocked" for its phases: execution + AI are gated, nothing is deployed.
