# Database — APTIVERSE

PostgreSQL + Prisma 6.19. Schema: `apps/api/prisma/schema.prisma` (41 models).
Diagram: [er-diagram.md](er-diagram.md) · Fields/constraints: [data-dictionary.md](data-dictionary.md)

## Dev vs test database separation

Two different databases, always. Destructive test setup (truncate, reset,
`migrate reset`, seed-overwrite) must never run against the dev database,
and never against anything holding real user data.

| Purpose | Env var | Example (local) |
|---|---|---|
| Development / app runtime | `DATABASE_URL` | `postgresql://aptiverse:aptiverse@localhost:5433/aptiverse_dev` |
| Automated tests | `TEST_DATABASE_URL` | `postgresql://aptiverse:aptiverse@localhost:5433/aptiverse_test` |

Rules:

- The Prisma schema reads `DATABASE_URL` only. Test runners must override
  `DATABASE_URL` with the `TEST_DATABASE_URL` value for the test process
  (PowerShell example below) — never point both at the same database.
- Before any destructive command, print/check which database the URL names.
  If the database name does not end in `_test`, stop.
- `prisma migrate reset` is a test/dev-scratch tool only. It drops all data.
- Seed demo accounts (`SEED_DEMO_ACCOUNTS=true`) are local-only: the seed
  refuses them when `NODE_ENV=production`, and the password comes from
  `SEED_DEMO_PASSWORD` (never hardcoded, never committed).
- Production uses its own `DATABASE_URL` from the host's secret store;
  migrations there run with `prisma migrate deploy` only (no `migrate dev`,
  no `db push`, no seed with demo accounts).

## Transaction conventions

- Multi-write domain operations (claim + submission, review decision +
  feedback + evidence, note save + revision bump) run inside one
  `db.$transaction(async (tx) => { ... })`; every query inside uses `tx`,
  never the outer client.
- Keep transactions short: no network calls, no password hashing, no file
  I/O inside. Validate input before opening the transaction.
- Rely on unique constraints for race safety (e.g. `TaskClaim` unique
  `(userId, taskId)`, `SubmissionRevision` unique `(submissionId, n)`) and
  translate Prisma `P2002` into a 409 in the API layer — do not
  check-then-create outside a transaction and assume it is race-free.
- Optimistic locking (e.g. `Note.revision`) must be atomic:
  `updateMany({ where: { id, revision }, data: { revision: { increment: 1 }, ... } })`
  and check the affected count; a read-then-update sequence races.
- Status transitions that must not double-apply should include the expected
  current status in the `where` clause and verify the row count.
- `updatedAt` is maintained by Prisma (`@updatedAt`); raw SQL updates bypass
  it — set `"updatedAt" = CURRENT_TIMESTAMP` explicitly in any raw UPDATE.

## Migration workflow (PowerShell, Windows)

Run from the repo root unless noted. One schema change = one migration;
never edit an already-applied migration — write a new one.

```powershell
# 1. Edit apps\api\prisma\schema.prisma, then format + validate
pnpm --filter @aptiverse/api exec prisma format
pnpm db:validate

# 2. Create + apply a migration on the DEV database (name it descriptively)
pnpm --filter @aptiverse/api exec prisma migrate dev --name describe_change

# 3. Regenerate the client (migrate dev does this; run manually after pulls)
pnpm --filter @aptiverse/api exec prisma generate

# 4. Seed (idempotent; safe to re-run). Optional local demo accounts:
$env:SEED_DEMO_ACCOUNTS = "true"
$env:SEED_DEMO_PASSWORD = "<choose-a-local-password>"   # min 8 chars, not committed
pnpm db:seed

# 5. Apply the same migrations to the TEST database
$env:DATABASE_URL = $env:TEST_DATABASE_URL
pnpm --filter @aptiverse/api exec prisma migrate deploy
Remove-Item Env:DATABASE_URL   # restore dev default from .env afterwards

# Production / CI: deploy only, never migrate dev
pnpm --filter @aptiverse/api exec prisma migrate deploy
```

Checklist for every schema change:

1. Non-destructive by default: add columns nullable or with defaults, add
   indexes, add constraints only after checking existing data satisfies them
   (e.g. orphan check before a new FK — see the B00 migration header).
2. Update [er-diagram.md](er-diagram.md) and [data-dictionary.md](data-dictionary.md)
   in the same change.
3. Run `prisma format` + `prisma validate`; commit schema + migration folder
   together.
4. Hand-written migrations (when `migrate dev` is unavailable) must match
   Prisma naming: index `"<Table>_<field1>_<field2>_idx"`, unique
   `"<Table>_<fields>_key"`, FK `"<Table>_<field>_fkey"`, and live in
   `apps/api/prisma/migrations/<YYYYMMDDHHMMSS>_<name>/migration.sql` with a
   timestamp after the previous migration.
