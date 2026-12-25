# B01 Architecture
Modules follow the B00 standard (route → middleware → thin handler → service → Prisma):
- `apps/api/src/modules/search/{routes,service}.ts` — FTS union search, suggestions,
  trending aggregate, private history. `optionalAuth` for guest+personal in one endpoint.
- `apps/api/src/modules/activity/{service,backfill}.ts` — recordActivity (transactional,
  idempotent), achievement definitions/evaluation, reliable-row backfill.
- `apps/api/src/modules/analytics/{routes,service}.ts` — DB-aggregated metrics.
- `apps/api/src/modules/goals/routes.ts` — CRUD + server progress.
- phase2 operations record activity in the same transaction as the verified write.
Frontend: TanStack Query server state (debounce 300ms + AbortSignal cancellation on
search), Zustand remains demo/UI only, URL-synced search query. No Elasticsearch/Redis/paid.

## Registering a future searchable type
1. Add the literal to `SEARCH_TYPES` (api service + @aptiverse/types + validation enum).
2. Add one branch builder to `SEARCHABLE_TYPES` returning the common column shape
   (type,id,title,description,snippet,href,meta,tech,level,source,updatedAt,score,saved,enrolled),
   with visibility rules in SQL (private types must be owner-scoped and return null for guests).
3. Add a generated tsvector column + GIN index in a new migration.
4. Map the kind label/action in web `search.types.ts`; remove the "Soon" tab label.
5. Document in OpenAPI/api-reference and add privacy + ranking integration tests.
The response shape does not change.
