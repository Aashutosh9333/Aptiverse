# B12 Seed & Migration Report

Migration `20261227000000_b12_community`: additive/non-destructive —
22 new tables, `ContentReport.targetThreadId/targetPostId`, enum/domain
CHECKs, FTS generated tsvector + GIN + trigram, append-only triggers
(revisions, accepted history, reputation ledger, moderation events).
Generated with `prisma migrate diff` from the pre-B12 schema, then
hand-appended constraints/FTS/triggers in B11 style. Prisma validate:
PASS (cached engine binaries via PRISMA_SCHEMA_ENGINE_BINARY /
PRISMA_QUERY_ENGINE_LIBRARY); `prisma generate`: PASS.

Seed (`seedB12`, create-if-absent, idempotent): 13 categories, 24 tags,
6 fictional non-login developers (@aptiverse.local, labelled fictional in
profile summary, public handles), 8 seeded threads covering all six
modes + attachable poll with votes + pinned announcement discussion,
answers/comments/nested replies, one accepted answer, votes, bookmarks,
follows, subscriptions. Reputation events are derived from the seeded
vote/accepted rows with the exact +2/-1/+10 rules and stable source
keys — never fabricated balances. Re-seeding never overwrites edits or
resurrects deleted votes/follows (graph seeds only when a seeded thread
is absent; follows/bookmarks only on first seed). Permission catalogue
68 after seed (65 + 3 community.*) via existing matrix re-assertion.
