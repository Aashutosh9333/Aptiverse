/**
 * @aptiverse/database — SERVER-ONLY.
 *
 * Database configuration types and connection-string safety utilities.
 * Never import this package from apps/web or any browser bundle: connection
 * strings are secrets. It intentionally does not depend on @prisma/client —
 * the Prisma client instance stays owned by apps/api (single instance);
 * this package only validates/masks/guards the configuration around it.
 */

export interface DatabaseConfig {
  /** Primary connection string (DATABASE_URL). Secret — never log raw. */
  url: string;
  /** Optional direct (non-pooled) connection string for migrations. */
  directUrl?: string;
  /** Optional pool size hint for the hosting provider. */
  poolMax?: number;
}

export interface ParsedDatabaseUrl {
  protocol: string;
  host: string;
  port: number | null;
  /** Database name (path segment), empty string if absent. */
  database: string;
  username: string;
  hasPassword: boolean;
  /** Query parameter names only — values may be secret, so they are omitted. */
  paramNames: string[];
}

/** Parse a postgres(ql):// connection string; returns null if invalid. */
export function parseDatabaseUrl(raw: string): ParsedDatabaseUrl | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") return null;
  return {
    protocol: url.protocol.replace(":", ""),
    host: url.hostname,
    port: url.port ? Number(url.port) : null,
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    username: decodeURIComponent(url.username),
    hasPassword: url.password.length > 0,
    paramNames: [...url.searchParams.keys()],
  };
}

const SENSITIVE_PARAMS = ["password", "sslpassword", "passfile"];

/**
 * Mask the password (and sensitive query params) in a connection string so
 * it is safe for logs and error messages. Unparseable input is fully masked
 * rather than echoed back.
 */
export function maskDatabaseUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "***invalid-database-url***";
  }
  if (url.password) url.password = "****";
  for (const param of SENSITIVE_PARAMS) {
    if (url.searchParams.has(param)) url.searchParams.set(param, "****");
  }
  return url.toString();
}

/**
 * True only when the database name clearly marks a throwaway test database:
 * `test`, `*_test`, `test_*`, or a `test` segment split by `_`/`-`
 * (e.g. `aptiverse_test`, `test-aptiverse`). `latest`, `contest`, and
 * production-looking names return false.
 */
export function isTestDatabase(urlOrName: string): boolean {
  const parsed = parseDatabaseUrl(urlOrName);
  const name = (parsed ? parsed.database : urlOrName).toLowerCase();
  if (!name) return false;
  return name.split(/[_-]/).includes("test");
}

/**
 * Guard for destructive operations (reset, truncate, drop): throws unless
 * the target is a test database. Call before any destructive script runs.
 */
export function assertTestDatabase(urlOrName: string, operation = "destructive operation"): void {
  if (!isTestDatabase(urlOrName)) {
    const parsed = parseDatabaseUrl(urlOrName);
    const target = parsed ? `${parsed.host}/${parsed.database || "(no database)"}` : "(unparseable target)";
    throw new Error(
      `Refusing ${operation}: target ${target} is not a test database ` +
        `(name must contain a "test" segment, e.g. aptiverse_test).`,
    );
  }
}

/** True for loopback hosts — useful to keep dev-only behaviour off prod. */
export function isLocalDatabase(raw: string): boolean {
  const parsed = parseDatabaseUrl(raw);
  if (!parsed) return false;
  return ["localhost", "127.0.0.1", "::1"].includes(parsed.host);
}
