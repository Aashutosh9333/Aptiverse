# B01 Security & Performance
Security: parameterized SQL everywhere (Prisma.sql bound params; injection-shaped
query tested inert); notes owner-scoped in SQL incl. facet counts; personal
filters 401 for guests; history owner-scoped (cross-user 404); trending aggregate
has no userId, min count 3/7d, email/phone-like queries excluded; intentional-only
history recording (GET never records); Zod bounds on every param (q≤100, limit≤50,
page≤1000, days≤366, tz IANA-validated); search rate-limit policy (120/min default,
env RATE_LIMIT_SEARCH_MAX); banned users blocked even on optionalAuth; authenticated
responses no-store (B00 middleware); achievements never presented as evidence.
Performance: GIN FTS + trigram indexes; bounded pagination; DB-side aggregation
(groupBy/raw daily bucketing); facet query is one grouped union; analytics series
zero-filled in app from aggregated rows only.
EXPLAIN ANALYZE (dev DB, tiny tables — seq scan expected at this size, 0.33ms):
Topic FTS branch seq-scans 5 rows; LearningActivity daily aggregation uses an
index scan on userId (0.08ms). GIN indexes exist for catalogue growth; re-check
plans when tables reach thousands of rows.
