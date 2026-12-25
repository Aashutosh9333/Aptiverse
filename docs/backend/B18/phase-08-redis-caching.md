# B18 Phase 08 — Redis / Caching Adapter (gated)

## Verdict
**Interface + in-memory fallback IMPLEMENTED and unit-tested; Redis
GATED** (not provisioned, client package not installed, never faked).
PostgreSQL remains authoritative for everything.

## What exists
- `apps/api/src/infra/cache.ts`: `CacheAdapter` (get/set/setIfAbsent/
  del/incr, mandatory TTL on every write), `MemoryCache` (bounded
  50k keys, expiry sweep, **labelled single-instance**), `RedisCache`
  (dynamic import of optional `redis` package), `cacheKey()` tenant
  discipline, `claimIdempotencyKey()` helper.
- Env: `REDIS_URL` (redis:// or rediss://). Setting it without the
  client package **fails fast in production**; dev warns + falls back.
  Enable for real: provision Redis → `pnpm --filter @aptiverse/api add
  redis` → set `REDIS_URL` → verify health shows redis mode.
- Health (admin Operations) reports the mode label; boot log warns in
  production when Redis is absent ("run exactly one API instance").

## Key namespaces / TTL / invalidation
All keys: `aptiverse:<namespace>:<tenant>:<rest>`; tenant = userId /
organizationId / `global` (never `global` for tenant data).

| Namespace | Use | TTL | Invalidation |
|---|---|---|---|
| `cache` | cached reads (flags/config are the current in-process examples, 10 s) | 10–300 s | explicit del on write + TTL backstop |
| `rate` | rate-limit counters | = window | expiry only |
| `idem` | idempotency claims | 24 h default | expiry only |
| `queue` | worker wake-up hints (optional; PG polling is the mechanism) | 60 s | expiry |
| `socket` | presence/typing (today in-process maps, 90 s/6 s) | 6–90 s | disconnect + expiry |

## Failure behaviour
Cache read/write errors = miss/no-op (logged), PG serves the request.
`incr`/`setIfAbsent` rethrow: abuse/idempotency guards fail **closed**,
never silently unlimited. Redis loss therefore degrades performance and
cross-instance coordination, not correctness of stored data.

## Honest current state / limits
- Rate limiting (`middleware/rate-limit.ts`), presence/typing and flag/
  config caches are still **in-process**: with >1 API instance, limits
  multiply per instance and presence fragments. The adapter is the seam
  to move them; that migration is not done and horizontal scaling is
  **not claimed** (see phase-11 socket gate).
- No cache-hit metrics exist yet (phase-18 hooks only).
