# B12 Completion Report — Community / Discussions (P33/P34)

Verdict: **BUILT — full verification deferred per user instruction**
(build now, full test after B18; only minimal compile checks + the new
B12 test files were run in this pass, listed exactly below).

## Delivered
- API: `apps/api/src/modules/community/` (core/service/routes/seed-data),
  mounted in `app.ts`; threads 501 stub deleted (49 `status(501)` routes
  remain in future-module stubs, was 53).
- 53 operations / 43 paths under `/api/v1/community` per contract:
  categories, tags, feed (7 tabs), search + suggestions (FTS), overview,
  thread CRUD/draft/publish/archive/history, posts (answers + nested
  comments), thread/post votes, accepted answer, poll get/vote/close,
  bookmark, subscription, tag/user follow, me/following|bookmarks|stats,
  mentions/suggestions, thread/post report (B10 queue), moderator
  pin/unpin/lock/unlock/restrict/remove/restore + post remove/restore,
  admin/analytics, users/:id/contributions, attachments upload/download.
- DB: 22 new models (195 → 217), migration
  `20261227000000_b12_community` (additive; CHECKs; FTS tsvector+GIN+
  trigram; append-only triggers). ContentReport discussion targets.
- Permissions: `community.moderate`, `community.announce`,
  `community.analytics.read` (catalogue 65 → 68, matrix + seed).
- Reputation: exact user-confirmed rules (+2/-1/+10, removals -2/+1/-10,
  create/answer 0, self-vote refused; 25/3/5 = 97 unit-tested),
  append-only idempotent ledger, separate from B01/B03/B04 indicators.
- Reuse: B10 reports/moderation/audit/restrictions, B01 search (new
  `discussion` branch) + achievements, B07 notification model +
  broadcaster seam, B04 profile handle DTO + local storage adapter,
  B08 blocks/privacy/notification preferences.
- Seed: 13 categories, 24 tags, 6 fictional non-login developers,
  8 threads (all six modes + poll + pinned announcement), answers/
  comments/accepted/votes/bookmarks/follows/subscriptions; reputation
  derived from seeded rows. Idempotent create-if-absent.
- OpenAPI: +43 paths / +53 operations → 582 unique paths / 699
  operations (script-counted, YAML parses).
- Frontend vocabulary matched: subscription `all|answers|mentions`
  (+aliases), post kind case-insensitive/`reply`, poll/codeSnippet
  shapes, aggregate wrappers (overview, me/stats, me/following, history).
- Tests written: unit 18, integration 13 (see testing-report.md).
  B10/B11 catalogue assertions updated (68 permissions, 11 targets).

## Checks actually run (minimal, per user override)
- `prisma validate` PASS; `prisma generate` PASS (cached engines via
  PRISMA_SCHEMA_ENGINE_BINARY / PRISMA_QUERY_ENGINE_LIBRARY).
- API `tsc --noEmit` PASS (twice, incl. after frontend-vocabulary change).
- ESLint on changed community/test files PASS.
- `prisma migrate deploy` on fresh dev DB PASS (all migrations incl. B12).
- Seed ×2 on dev DB PASS (run 1: 8 threads created; categories 13,
  threads 8, 6 modes, posts 11, reputation events 49 / +106 points,
  permissions 68, poll votes 5).
- B12 unit only: 18/18 PASS. B12 integration only: 13/13 PASS
  (real PostgreSQL test DB; harness migrate + seed×2 + API subprocess).
- OpenAPI YAML parse + count script: 582 paths / 699 operations.

## NOT run (deferred to after B18, per user)
Full unit suite, full integration suite, e2e, production build, full
lint/typecheck across workspaces. B12 is not claimed fully verified
until that regression passes.

## Honest limitations
Local-FS attachment storage (needs object storage + malware scanning);
single-instance realtime/rate-limit (Redis future); trending is
recent-activity + score ordering (no decay model); feed cursor is an
opaque offset cursor; moderator-removed content keeps prior vote
reputation (only accepted-answer +10 reverses on removal, per the exact
rules); no background worker (poll close is lazy by closesAt + explicit
close). No ZIP (only when user asks). apps/web untouched by backend.

## Frontend (P33/P34)
Real API wiring via typed client + TanStack Query hooks, optimistic vote/bookmark/follow/accepted/subscription with rollback, six modes, create drawer (draft/publish/poll/code), poll card, mentions, history, report, moderator menu, SEO metadata+sitemap, mock files deleted, Zustand UI-only. Web tsc --noEmit PASS, ESLint touched areas PASS. Community Reputation labelled separate from B01 learning/B03 evidence/B04 portfolio.
## Verification status
Full regression suite DEFERRED to after B18 per user instruction (build-only now). Checks actually run: prisma validate/generate, API+web typecheck, lint, migrate deploy fresh DB, seed x2, B12 unit 18/18, B12 integration 13/13. Verdict: B12 COMPLETE WITH MINOR ISSUES (minor = documented production limitations + deferred full regression).
