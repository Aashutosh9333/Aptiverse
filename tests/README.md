# APTIVERSE tests

| Suite | Command | Needs |
| --- | --- | --- |
| Unit (`tests/unit/`) | `pnpm test` | nothing (no DB, no server) |
| Integration (`tests/integration/`) | `pnpm test:integration` | PostgreSQL test database via `TEST_DATABASE_URL` |
| E2E (`tests/e2e/`) | `pnpm test:e2e` | built web app (`pnpm --filter @aptiverse/web build`), Playwright Chromium |

## Integration suite

The old env-gated `tests/unit/phase2-api.test.ts` (2 skipped tests against a
manually started API) was replaced by this suite in B00 slice D.

```bash
# Example against the local compose Postgres (docker-compose.yml, :5433)
TEST_DATABASE_URL=postgresql://aptiverse:aptiverse-local@127.0.0.1:5433/aptiverse_test \
  pnpm test:integration
```

What it does (`tests/integration/global-setup.ts`):

1. Requires `TEST_DATABASE_URL` and refuses to run unless the database name
   contains a `test` segment (`assertTestDatabase` from
   `@aptiverse/database`) — it will never migrate/seed a dev/prod database.
2. Runs `prisma migrate deploy` and seeds **twice** (idempotency).
3. Starts the real API as a subprocess (`tsx apps/api/src/server.ts`):
   main instance on `:4021` with generous rate limits, plus a dedicated
   instance on `:4022` with `RATE_LIMIT_AUTH_MAX=3` for the 429 contract
   test. Both are killed on teardown.

Tests use unique emails per run, so reruns pass without resetting the test
database. Coverage: health/error contract, public catalogue + pagination,
Better Auth register/login/logout, enroll/lesson/quiz, notes revision
conflicts + cross-user isolation, collections/saved resources, resource
submission URL validation, the full claim → revision → review → evidence
workflow (feedback/criteria rules, evidence exactly once, visibility +
revoke, self-review forbidden, reviewer-only), notifications,
`users/me/state`, seed idempotency counts, and auth rate limiting (429).

In CI the integration job provides a `postgres:16` service and sets
`TEST_DATABASE_URL` accordingly (see `.github/workflows/ci.yml`).
