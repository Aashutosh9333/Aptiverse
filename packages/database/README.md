# @aptiverse/database — SERVER-ONLY

Database config types and connection-string safety utilities: `parseDatabaseUrl`,
`maskDatabaseUrl` (log-safe), `isTestDatabase` / `assertTestDatabase` (guard for
destructive scripts), `isLocalDatabase`.

Never import from apps/web or any browser bundle. No `@prisma/client` dependency:
the Prisma client instance stays owned by apps/api.
