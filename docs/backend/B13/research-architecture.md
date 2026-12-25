# B13 Research — Architecture

## Core split
- **Canonical paper**: shared scholarly *metadata* (`ResearchPaper`
  + authors, identifiers, access locations, topics, relations).
  One row per real-world paper; exact-identifier dedupe maintains it.
- **Private workspace**: per-user rows (library `UserPaper`,
  documents, annotations, notebook + revisions, saved citations).
  Never returned to anyone but the owner.
- **Collections** bridge the two: personal or B14-scoped
  (INSTITUTION/DEPARTMENT/COHORT), metadata-only items.

## Layers
`apps/api/src/modules/research/` — `core.ts` (pure logic: normalization,
dedupe scoring, OA classification, citation/bibliography formatters,
attention calculator), `providers.ts` (official-API clients with
pacing/timeout/retry/cache), `service.ts` (persistence, authorization
helpers, DTOs), `routes.ts` (55 operations, Zod DTOs, rate limits),
`seed-data.ts` (`seedB13`, idempotent, after `seedB14`).

## Reuse, not reinvention
B01 activity/resource/saved-resource, B04 local-media storage, B10
reports + admin permission/audit, B11 global search, B12 discussions,
B14 institution context/permissions. See model-reuse-audit.md.

## Invariants
Metadata is shareable; workspace is private; restricted papers vanish
for non-admins; full text is never fetched or seeded; provider data
is labelled with source; fuzzy dedupe never auto-merges.
