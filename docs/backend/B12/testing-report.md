# B12 Testing Report

Per user instruction (24 Dec 2026): build now, full test after B18.
Written but NOT run as a full regression in this pass:
- `tests/unit/b12-community.test.ts` — six modes, exact reputation table
  + 25/3/5=97 worked example, transition reversals, mentions, cursor,
  poll maths, visibility predicates, community.* matrix, frontend
  vocabulary mapping.
- `tests/integration/b12-community.test.ts` — real PG harness: seed
  state (13 categories/68 permissions, seed×2 in global setup), draft
  privacy, publish/search/global-search, answers/replies, vote
  dedupe/flip/removal reputation sequence, accepted same-thread/one/
  reversal, poll dedupe/close, bookmarks/follows/subscriptions,
  moderator lock/pin-announcement/remove/restore, analytics gate,
  B10 report reuse + dedupe, contributions privacy, ledger append-only.
- Updated catalogue assertions: B10/B11 unit (65→68, target types 9→11)
  and B11 integration permission count (65→68).

Checks actually run in this pass are listed in completion-report.md.
Full unit/integration/e2e/build regression is deferred to after B18
per user instruction — B12 must not be described as fully verified
until that run passes.
