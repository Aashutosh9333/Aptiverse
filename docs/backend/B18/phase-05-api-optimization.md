# B18 Phase 5 — API Optimization

## OpenAPI truth (fixed)

- The spec had **duplicate YAML path keys**: `/api/v1/notifications` and
  `/api/v1/notifications/read-all` each appeared twice (a stale pre-B08
  block plus the real B08 block). YAML parsers keep the last, so the
  effective spec was always 798 paths / 971 operations while docs claimed
  800/973. **Fixed:** stale blocks removed; spec is now honestly
  **798 paths / 971 operations**, matching the 971 unique statically
  resolvable Express routes.
- Cross-check method: literal + constant-resolved `router.*` registrations
  (978) dedupe to 971 unique; the 7 duplicates were the dead stubs/seed
  handler removed in part 1. Loop-registered routes (practice/career
  action arrays) are the residual blind spot of static counting — runtime
  route listing in the regression gate should confirm 971.
- Stub routes are documented in OpenAPI as if implemented. Until the
  delete-or-decide pass (phase-03), consumers cannot tell from the spec
  alone. Recommendation: mark stub operations `deprecated: true` with a
  "501 — not implemented" description, or remove them with the stubs.

## Fixed in part 1

1. **Standard error envelope for stubs** (was bare `{error}`): all 32
   remaining 501s return `{success,error,message,requestId}`; AI returns
   503 `AI_UNAVAILABLE` in the same envelope via the central handler.
2. **Error-detail envelope spoofing**: legacy detail fields spread at top
   level could overwrite `success/error/message/requestId`. Reserved keys
   are now stripped from the spread.
3. **Health endpoint disclosure**: unauthenticated `/api/v1/health` no
   longer returns `env`/`version` (status + uptime only).
4. **Pagination/input caps** on touched list endpoints (practice
   templates/problems `take: 200`; category/difficulty/topic/q length
   caps). General pattern elsewhere is already `take` + pagination meta;
   the 296 no-`take` heuristic hits are triaged in phase-04.
5. **Legacy seed-catalogue responses labelled** (`source: "seed-catalogue"`
   vs `"database"` for resource detail), so clients/audits can tell demo
   catalogue data from DB data. Resource detail now resolves DB ids first
   (previously list ids from the DB handler could 404 on detail).

## Open (ranked)

1. **No response compression / ETag strategy** documented for list-heavy
   public endpoints; rely on platform (Next/host) or add deliberately —
   measure payload sizes first, do not guess.
2. **Rate-limit headers vs body**: limiter sets `X-RateLimit-*` +
   `Retry-After` (good); general limiter runs before auth so it keys by IP
   even for signed-in users (per-user buckets only on route-level
   limiters). Acceptable single-instance; revisit with Redis (phase-02).
3. **API versioning**: everything is `/api/v1` with additive changes;
   breaking legacy-route removals (phase-03 delete list) should be batched
   and announced, not dribbled.
4. **`operations.json` (156 keys) is a partial P-page mapping**, not a
   full operation index — label it as such or regenerate from OpenAPI.
5. Performance numbers: none measured in part 1 (no live server/DB).
   Coordinator gate should capture p95 for hot reads on seeded data and
   record the dataset size alongside, or not quote numbers at all.
