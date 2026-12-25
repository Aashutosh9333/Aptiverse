# Aptiverse

Unified tech ecosystem: Learn → Practice → Build → Contribute → Get Reviewed → Prove Your Skills → Grow Your Career. Proprietary platform code; provided learning resources are free.

**State (25 Dec 2026, B18 part 1):** all 40 frontend screens implemented (43 routes); backends B00–B16 built (Express 5 + PostgreSQL/Prisma, 289 models, Better Auth 1.7.31 exact) covering search/analytics, projects, review engine, portfolio, jobs, recruitment, messaging, settings/security, curriculum studio, admin/moderation, help/support, community (B12), research (B13), institutions/cohorts (B14), career/resume (B15) and interview practice/coding (B16). OpenAPI: 798 paths / 971 operations (B18 removed duplicate YAML path keys that inflated the old 800/973 count); 32 reachable 501 stubs remain (owner/reason/gate in `docs/backend/B18/phase-03-code-quality-tech-debt.md`). **B17 Centralized AI Engine is skipped by founder decision** — AI endpoints return labelled 503 `AI_UNAVAILABLE`, simulations stay labelled. **Secure code execution is production-gated**: no isolated provider is provisioned, so run/submit return honest 503 `EXECUTION_UNAVAILABLE` and no code ever executes in the API/web process. Not production-ready and not deployed; do not deploy with real user data yet. B18 hardening/audit: `docs/backend/B18/` (part 2 added gated infra adapters — cache/storage/email/metrics, PG outbox worker, health probes, Docker/CI, backup/load scripts; Redis/S3/scanner/hosting remain unprovisioned).

## Start (Windows PowerShell)

```powershell
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
# edit .env: set POSTGRES_PASSWORD; edit apps/api/.env: set DATABASE_URL
# (same password, localhost:5433) + a long random BETTER_AUTH_SECRET (32+ chars)
docker compose up -d
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
pnpm dev
```

Web: http://localhost:3000 · API health: http://localhost:4000/api/v1/health · API docs (dev only): http://localhost:4000/api/docs

## Verify

```powershell
pnpm db:validate
pnpm lint
pnpm typecheck
pnpm test
$env:TEST_DATABASE_URL="postgresql://aptiverse:aptiverse-local@localhost:5433/aptiverse_test"
pnpm test:integration
pnpm build
pnpm test:e2e
```

Integration tests refuse non-test database names. See `docs/backend/B00/`–`B16/` and `docs/backend/B18/` (audit, security, auth, testing, completion reports), `docs/api/` (OpenAPI + reference), `docs/database/` (ER diagram, data dictionary), `docs/system-design/` (40 page architecture decisions).
