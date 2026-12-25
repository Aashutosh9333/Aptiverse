# B11 Architecture

## Subdomains (separated, shared core)
- `apps/api/src/modules/help/` — categories, articles, versions, FAQ,
  feedback, search, analytics; `core.ts` shared primitives; `seed-data.ts`.
- `apps/api/src/modules/support/` — tickets, conversations, notes,
  assignment, escalation, attachments, satisfaction.
- `apps/api/src/modules/policies/` — policy documents/versions/acceptance,
  cookie inventory/preferences.
- `apps/api/src/modules/status/` — public status + incident publishing.

## Reuse (no competing systems)
- B01: PostgreSQL FTS/GIN/trigram pattern; `help_article` added to global
  search registry. Help search is its own bounded endpoint over published
  articles/FAQs/effective policies.
- B07: `notifyTx` + dedupe keys + B08 preference gate for ticket/policy
  notifications. Email counted only when the provider confirms.
- B08: privacy/export/lifecycle; cookie choices stored in `CookieConsent`.
- B09: one structured block format (`blockSchema`) for articles/policies;
  version/publish pattern.
- B10: RBAC permissions/custom roles, hash-chained audit, moderation
  reports/appeals, health probes, media storage adapter + sniffing.

## Boundaries
Public DTOs contain published/effective content only. Ticket DTOs are
owner- or scope-filtered in queries, never in the UI. Internal notes are
excluded from requester queries. No microservices; one Express API.
