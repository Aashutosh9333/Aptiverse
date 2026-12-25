import { env, isProduction } from "../config/env.js";
import { logger } from "../shared/logger.js";

// B18 phase 08 — cache / ephemeral-state adapter.
//
// PostgreSQL is ALWAYS authoritative. This adapter holds only disposable
// state: cached reads, rate-limit counters, idempotency keys, queue
// wake-up hints and socket presence/typing. Losing it must degrade to
// "slower / single-instance", never to data loss or wrong answers.
//
// Modes (honest labels, surfaced in health):
// - "memory": in-process Map. SINGLE-INSTANCE ONLY. Rate limits,
//   presence and idempotency do not span replicas; run one API instance.
// - "redis":  REDIS_URL configured AND the optional `redis` client
//   package installed. The package is loaded dynamically so the repo
//   carries no hard dependency until Redis is actually provisioned.
//   Configuring REDIS_URL without the package fails fast in production
//   (operator intent must not silently degrade) and warns + falls back
//   to memory outside production. Redis is never faked.
//
// Key discipline: every key is `aptiverse:<namespace>:<tenant>:<rest>`
// via cacheKey(). Namespaces: cache | rate | idem | queue | socket.
// Tenant is a userId / organizationId / "global" — tenant-scoped data
// must never use "global". Every entry carries a TTL; there is no
// immortal cache entry. Invalidation is explicit del() on write paths
// plus short TTLs as the backstop (see phase-08 doc table).

export type CacheNamespace = "cache" | "rate" | "idem" | "queue" | "socket";

export function cacheKey(
  namespace: CacheNamespace,
  tenant: string,
  rest: string,
): string {
  const safeTenant = tenant.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 128);
  return `aptiverse:${namespace}:${safeTenant}:${rest}`;
}

export interface CacheAdapter {
  readonly mode: "memory" | "redis";
  /** True only when state is shared across API instances. */
  readonly shared: boolean;
  get(key: string): Promise<string | null>;
  /** ttlSeconds is mandatory — no immortal entries. */
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  /** Set only if absent (idempotency claims). Returns true if claimed. */
  setIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  del(key: string): Promise<void>;
  /** Atomic counter with TTL on first increment (rate limiting). */
  incr(key: string, ttlSeconds: number): Promise<number>;
  close(): Promise<void>;
}

const MAX_MEMORY_KEYS = 50_000;

export class MemoryCache implements CacheAdapter {
  readonly mode = "memory" as const;
  readonly shared = false;
  private store = new Map<string, { value: string; expiresAt: number }>();

  private live(key: string): { value: string; expiresAt: number } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry;
  }

  private sweepIfNeeded(): void {
    if (this.store.size < MAX_MEMORY_KEYS) return;
    const now = Date.now();
    for (const [k, v] of this.store) {
      if (v.expiresAt <= now) this.store.delete(k);
    }
    // Still full of live keys: evict oldest-inserted (Map order).
    while (this.store.size >= MAX_MEMORY_KEYS) {
      const oldest = this.store.keys().next().value;
      if (oldest === undefined) break;
      this.store.delete(oldest);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.live(key)?.value ?? null;
  }
  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.sweepIfNeeded();
    this.store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }
  async setIfAbsent(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (this.live(key)) return false;
    await this.set(key, value, ttlSeconds);
    return true;
  }
  async del(key: string): Promise<void> {
    this.store.delete(key);
  }
  async incr(key: string, ttlSeconds: number): Promise<number> {
    const entry = this.live(key);
    const next = (entry ? Number(entry.value) || 0 : 0) + 1;
    this.store.set(key, {
      value: String(next),
      expiresAt: entry?.expiresAt ?? Date.now() + ttlSeconds * 1000,
    });
    return next;
  }
  async close(): Promise<void> {
    this.store.clear();
  }
}

// Minimal structural type for the optional `redis` client (node-redis v4+
// API surface we use). Declared locally so typecheck needs no package.
interface RedisLike {
  connect(): Promise<unknown>;
  get(key: string): Promise<string | null>;
  set(
    key: string,
    value: string,
    options: { EX: number; NX?: boolean },
  ): Promise<string | null>;
  del(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  quit(): Promise<unknown>;
  on(event: string, listener: (err: Error) => void): unknown;
}

export class RedisCache implements CacheAdapter {
  readonly mode = "redis" as const;
  readonly shared = true;
  constructor(private client: RedisLike) {}

  // Failure behaviour: cache errors are logged and treated as a miss /
  // no-op for reads and writes (PG stays authoritative), EXCEPT incr and
  // setIfAbsent which guard abuse/idempotency — those rethrow so callers
  // fail closed rather than silently allowing duplicates/unlimited hits.
  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (err) {
      logger.warn("cache get failed; treating as miss", { err });
      return null;
    }
  }
  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    try {
      await this.client.set(key, value, { EX: ttlSeconds });
    } catch (err) {
      logger.warn("cache set failed; continuing without cache", { err });
    }
  }
  async setIfAbsent(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    const result = await this.client.set(key, value, {
      EX: ttlSeconds,
      NX: true,
    });
    return result === "OK";
  }
  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (err) {
      logger.warn("cache del failed; TTL backstop applies", { err });
    }
  }
  async incr(key: string, ttlSeconds: number): Promise<number> {
    const value = await this.client.incr(key);
    if (value === 1) await this.client.expire(key, ttlSeconds);
    return value;
  }
  async close(): Promise<void> {
    await this.client.quit().catch(() => {});
  }
}

let cached: Promise<CacheAdapter> | null = null;

/** Process-wide adapter. See mode rules at the top of this file. */
export function getCache(): Promise<CacheAdapter> {
  if (!cached) cached = createCache();
  return cached;
}

/** Synchronous label for health/logs without forcing a connection. */
export function cacheModeLabel(): string {
  return env.REDIS_URL
    ? "redis (configured; shared across instances)"
    : "memory (single-instance only)";
}

async function createCache(): Promise<CacheAdapter> {
  if (!env.REDIS_URL) {
    logger.info("cache adapter: in-memory (single-instance only)");
    return new MemoryCache();
  }
  try {
    // Optional dependency, intentionally not in package.json until Redis
    // is provisioned: `pnpm --filter @aptiverse/api add redis`.
    const specifier = "redis";
    const mod = (await import(/* @vite-ignore */ specifier)) as {
      createClient: (opts: { url: string }) => RedisLike;
    };
    const client = mod.createClient({ url: env.REDIS_URL });
    client.on("error", (err) =>
      logger.error("redis client error", { err }),
    );
    await client.connect();
    logger.info("cache adapter: redis (shared across instances)");
    return new RedisCache(client);
  } catch (err) {
    if (isProduction) {
      throw new Error(
        "REDIS_URL is configured but the Redis client is unavailable " +
          "(install the optional `redis` package and check connectivity). " +
          "Refusing to silently degrade to single-instance memory in production.",
        { cause: err },
      );
    }
    logger.warn(
      "REDIS_URL set but redis client unavailable; falling back to in-memory cache (dev only)",
      { err },
    );
    return new MemoryCache();
  }
}

/**
 * Idempotency claim helper: first caller wins for ttlSeconds; duplicate
 * submissions (retries, double-clicks) see `false` and must return the
 * original result / 409 instead of re-executing. Tenant-scoped key.
 * NOTE: with the memory adapter this is per-instance only.
 */
export async function claimIdempotencyKey(
  tenant: string,
  key: string,
  ttlSeconds = 86_400,
): Promise<boolean> {
  const cache = await getCache();
  return cache.setIfAbsent(cacheKey("idem", tenant, key), "1", ttlSeconds);
}
