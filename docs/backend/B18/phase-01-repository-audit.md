# B18 Phase 1 — Repository Audit

Baseline counts and the B00–B17 classification matrix live in
`repository-baseline.md`. This file records audit findings ranked, with
fixed/open status after part 1.

## Fixed

1. **Duplicate compose files (High for local dev).** `compose.yaml`
   (postgres user, port 5432) vs `docker-compose.yml` (aptiverse user, port
   5433) — Docker Compose prefers `compose.yaml`, and neither password
   matched the `DATABASE_URL` in `.env.example` / `apps/api/.env.example`
   (both point at `localhost:5433`, aptiverse user). The documented
   quickstart could not connect. **Fixed:** single canonical `compose.yaml`
   (aptiverse/aptiverse, 5433, healthcheck, password interpolated from root
   `.env` `POSTGRES_PASSWORD` — no hardcoded password), `docker-compose.yml`
   deleted, root `.env.example` + README start steps updated.
2. **Stale README state (Medium).** README still described "24 Dec, B11,
   195 models". **Fixed:** updated to B16/B18 state, corrected OpenAPI
   798/971 and 32 reachable stubs, B17-skip and execution-gate stated.
3. **Root `.env.example` drift (Low).** Missing B13/B16 vars that
   `apps/api/.env.example` has (research providers, execution). **Fixed**
   for execution vars + `POSTGRES_PASSWORD`; research/media vars remain
   documented only in `apps/api/.env.example` (the API reads that file —
   root copy is for compose/tooling, now stated in both).
4. **Dead code masquerading as stubs (Medium).** 6 of 40 registered 501s
   were unreachable (real `phase2` handlers mounted earlier win):
   `GET /evidence/:id`, `PATCH /evidence/:id/visibility`,
   `GET /submissions/:id`, `POST /submissions/:id/revisions`,
   `GET /tasks`, `GET /tasks/:id`. Plus a dead duplicate
   `GET /resources` seed handler. **Removed** (see phase-03/05).

## Open (ranked)

1. **Not a git repository in this workspace** — no history, blame, or
   diff-based review possible here; the user's copy is the source of truth.
   Coordinator should confirm the delivered tree matches their repo.
2. **`.next` build cache present in tree** (`apps/web/.next`, gitignored).
   Secrets-pattern scan hits inside webpack packs are build artifacts, not
   source — but the tree should not be shipped with `.next`/`node_modules`
   (ZIP rules already exclude them; keep it that way).
3. **FILE_TREE.txt is stale** (23 Dec scaffold snapshot, 44 KB). Regenerate
   or delete in part 2/3; it currently misleads audits.
4. **Largest files** (maintainability): `institutions/routes.ts` 6,022
   lines; `messaging/service.ts` 2,672; `research/routes.ts` 2,646;
   `community/routes.ts` 2,449; web `HelpCenterPage.tsx` 1,487. Splitting
   is part-2/3 tech debt, not a part-1 rewrite.
5. **25 web files start with `// TODO: implement …` and export `null`
   components** (15 `components/ui/*` primitives + 10 project
   catalogue/workspace placeholders). Static grep found no imports of
   `@/components/ui/*`, so they appear dead — but that must be confirmed
   before deletion (phase-03).

## Secrets scan (patterns only, no values printed)

Scanned source/docs/config (excluding `node_modules`, `.next`, `dist`,
lockfile) for private keys, AWS/GitHub/OpenAI-style tokens, JWTs,
password-bearing Postgres URLs, and hardcoded password/secret assignments:

- Private keys / AWS key ids / GitHub tokens / OpenAI-style keys / JWTs: **0**.
- Postgres URLs with passwords: 20 hits — all in `.env.example` files,
  README/tests docs, CI service definition, test fixtures/helpers. These
  are local/CI placeholder credentials, not production secrets; the CI
  Postgres is an ephemeral service container. Still, examples should keep
  using obvious placeholders (root `.env.example` now says
  `change-me-local-only` for compose).
- Hardcoded assignments: 18 hits — test fixtures (seeded test accounts,
  OTP/password test values) and one settings label file. No production
  credential found. Test-account passwords in integration tests are a
  known, accepted pattern only while those accounts exist solely in test
  databases; seed demo accounts must stay opt-in + non-prod (already the
  documented rule).
- No real `.env` file exists in the tree (only three `.env.example` files);
  `.gitignore` covers `.env*` except examples.

## Dependency audit attempt

`pnpm audit` **not run** — pnpm is absent from this sandbox and part 1
installed nothing. This is an open item for CI/coordinator, not a pass.
Direct-dependency inventory + version-split risks: phase-03.
