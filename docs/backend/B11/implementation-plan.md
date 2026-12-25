# B11 Implementation Plan — Help / Support / Legal / KB

> **Legal status:** policy technical implementation is not legal approval. Seeded policies are legally unreviewed drafts and are not production-approved. Unsupported features are not operational.

## Scope
Replace P32 sample-labelled Help and B10 minimal support with real
PostgreSQL-backed subdomains: knowledge base, support tickets, policies,
cookie choices and public status, inside the existing 40 screens (P32
public, P30 admin). No new primary screens.

## Sequence executed
1. Audit P32/P30/models → `frontend-backend-mapping.md`.
2. Schema: 175 → 195 models (20 new), non-destructive migration
   `20261226000000_b11_help_support_policies_status`.
3. Permissions: 52 → 65; Limited/Authorized definitions (see
   `authorization-matrix.md`).
4. Modules: `help`, `support`, `policies`, `status` + shared `help/core.ts`,
   reusing B01 search, B07 notifications, B08 privacy, B09 blocks, B10
   RBAC/audit/media/health.
5. Seed: 10 categories, 14 published factual articles, 12 FAQs, 9 policy
   drafts (unreviewed, unpublished), opt-in demo ticket only.
6. P32 rewired server-backed; mock deleted. P30 workspace extended.
7. OpenAPI/contracts, tests (unit/integration/e2e), docs.

## Decisions
- Published article snapshot on `HelpArticle`; single DRAFT version holds
  edits, so drafts cannot leak into public reads/search.
- Policy publication ≠ effectiveness; future-effective versions schedule.
- Public `ServiceIncident` is separate from B10 internal `SecurityIncident`.
- What's New removed: no changelog backend exists; none fabricated.
- Guest tickets via one-time recovery token (hash stored, 30-day TTL).
