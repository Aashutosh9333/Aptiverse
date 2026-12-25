# B07 Seed & Migration Report

Migration `20261224700000_b07_messaging_inbox`: additive only, 12 tables,
indexes, FKs, CHECK constraints (context shape, sender/system equivalence,
read ≤ delivered, no self-block), partial uniques (one context
conversation, one pending invitation), generated tsvector + GIN, trigram
indexes, append-only audit trigger. Applied to shadow + test databases;
`migrate diff` shadow → schema shows only migration-owned FTS/trigram
extras (B01–B06 pattern), no structural drift. 115 models total.

Demo seed `seedDemoMessaging()`: fictional, demo-accounts-only gate
inherited, stable IDs (`demo-conv-learner-reviewer`,
`demo-conv-demo-group`), `isDemo=true` with UI demo label, chronological
timestamps, create-if-absent, cursors at end. Idempotent across repeated
seeds (global setup seeds twice); never overwrites real data; demo
password only via env, never hardcoded. No fabricated presence is seeded.
