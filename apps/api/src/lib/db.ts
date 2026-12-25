import { PrismaClient } from "@prisma/client";
import { dbConfigured, env } from "../config/env.js";
import { logger } from "../shared/logger.js";

// Central Prisma singleton, lazily constructed on first use so the API
// boots for health checks even before `pnpm db:generate` / DATABASE_URL
// setup (constructing PrismaClient eagerly can reject asynchronously when
// the query engine is missing). The global cache prevents duplicate clients
// under tsx watch / hot reload in development.

const globalForPrisma = globalThis as typeof globalThis & {
  aptiversePrisma?: PrismaClient;
};

let client: PrismaClient | undefined = globalForPrisma.aptiversePrisma;

/** The real PrismaClient instance (constructed on first call). */
export function getDbClient(): PrismaClient {
  if (!client) {
    client = new PrismaClient({
      log: env.LOG_LEVEL === "debug" ? ["warn", "error"] : ["error"],
    });
    if (env.NODE_ENV !== "production") {
      globalForPrisma.aptiversePrisma = client;
    }
  }
  return client;
}

/**
 * Lazy proxy used by route modules: `db.note.findMany(...)` etc. work as
 * before, but nothing is constructed until the first property access.
 * Code that needs the genuine instance (Better Auth adapter) should use
 * getDbClient().
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const real = getDbClient() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(real)
      : value;
  },
});

export { dbConfigured };

/** Connectivity probe with a hard timeout; never throws. */
export async function checkDbConnection(timeoutMs = 2000): Promise<boolean> {
  if (!dbConfigured) return false;
  try {
    await Promise.race([
      getDbClient().$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("db check timeout")), timeoutMs),
      ),
    ]);
    return true;
  } catch (err) {
    logger.warn("database connectivity check failed", { err });
    return false;
  }
}

let disconnected = false;

/** Graceful, idempotent disconnect for shutdown. No-op if never connected. */
export async function disconnectDb(): Promise<void> {
  if (disconnected || !client) return;
  disconnected = true;
  try {
    await client.$disconnect();
  } catch (err) {
    logger.warn("database disconnect failed", { err });
  }
}
