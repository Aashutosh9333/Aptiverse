# Community Architecture

Centralized `apps/api/src/modules/community/` (core pure rules, service DTOs/ledger/notifications/mentions, routes, seed-data) in modular monolith. Reuses B10 reports/moderation/audit, B01 search+achievements, B07 Notification+socket broadcaster seam, B04 handles/storage, B08 blocks/privacy. See architecture.md.
