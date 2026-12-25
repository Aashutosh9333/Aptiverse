# B11 Frontend–Backend Mapping (audit, 24 Dec 2026)

## Baseline audited
- 175 Prisma models (B00–B10), unit 151 / integration 172 / e2e 59,
  OpenAPI 479 paths (task baseline; file grep counts 481 `  /` lines
  including non-path entries — recount method recorded in testing-report).
- B10 support is minimal-real: `SupportTicket`/`SupportTicketMessage`
  (statuses open/pending/resolved/closed, internal flag), user create/list/
  reply (`modules/reports/routes.ts`), admin queue + PATCH
  (`modules/operations/routes.ts`, `admin.support.read/write`), P30 support
  view/drawer server-backed via bootstrap. No assignment history, events,
  attachments, escalation, satisfaction, guest tickets, or ticket analytics.
- P32 (`/info/[slug]`, `features/help`, ~120 files) is entirely
  sample-labelled mock: `data/help.mock.ts` (9 categories with fabricated
  article counts, 12 articles, 8 FAQs, 10 demo-summary policies with fake
  v1.0–v1.2 history, 4 fictional tickets, fabricated uptime/incidents/
  maintenance/release notes, seed appeal), Zustand store holding tickets/
  appeals/feedback/acknowledgements locally, service files declaring typed
  contracts (`/api/v1/help/*`) that do not exist server-side. Slug routing
  is client-side over the mock arrays; unknown slugs silently fall back to
  overview. No SEO metadata, no real search, feedback, acceptance or status.
- Reuse seams confirmed: B01 FTS pattern (generated weighted tsvector +
  GIN + pg_trgm, `websearch_to_tsquery`, bound params, `SEARCHABLE_TYPES`
  registry); B07/B08 notifications (`Notification.dedupeKey`,
  `shouldNotifyInApp` preference gate, categories product/security);
  B08 privacy/export/lifecycle (no cookie-consent model exists — only the
  Better Auth session cookie is set; no analytics/marketing trackers in
  web); B09 structured block document (`curriculum/content.ts`
  `blockSchema`, executable-markup rejection) + version/publish pattern;
  B10 RBAC (`authorization/core.ts`, deny-by-default, custom roles),
  hash-chained `AdminAuditLog`, moderation reports/appeals, health probes
  (`operations/health.ts`), media storage adapter + magic-byte validation
  (`portfolio/media.ts`), platform config registry.

## Authoritative B11 matrix (Super/Admin/Support/Moderator/User)
Public articles Y/Y/Y/Y/Y · create ticket Y/Y/Y/Y/Y · own tickets Y/Y/Y/Y/Y ·
assigned tickets Y/Y/Y/Ltd/- · assign Y/Y/Ltd/-/- · reply Y/Y/Y/Ltd/Own ·
internal notes Y/Y/Y/Ltd/- · resolve Y/Y/Y/Ltd/- · manage articles
Y/Y/Authorized/-/- · publish articles Y/Authorized/-/-/- · publish policies
Authorized/Authorized/-/-/- (explicit permission) · analytics Y/Y/Ltd/-/-.
Auditor (B10 role, outside this matrix) stays read-only: help/policy/status
admin reads, no ticket bodies (privacy), no writes.

- **Limited (Moderator, tickets)**: only tickets assigned to them or
  escalated to the moderation team and claimed by them; read/reply/note/
  resolve those; queue shows only that scope; no assign-to-others, no
  unassigned queue, no analytics. Enforced by scoped queries, not UI.
- **Limited (Support, assign)**: claim unassigned, release/reassign own,
  escalate; cannot assign a ticket to another person.
- **Limited (Support, analytics)**: operational ticket/help counts only —
  no policy-acceptance, per-user or satisfaction-comment data.
- **Authorized**: the named explicit permission is required and is NOT
  implied by the role title: `admin.help.write` (Support manage articles),
  `admin.help.publish` (Admin publish articles), `admin.policies.publish`
  (Super/Admin publish policies). Granted/revoked only via B10 custom-role
  assignment (audited); Super Admin holds publish permissions explicitly in
  its seeded set and is still MFA/recent-auth gated + audited. Tests prove
  403 before grant and 200 after grant for Admin/Support cells.

## P32 slug → backend (no new primary screens; `/info/[slug]` preserved)
help/getting-started/faq/contact/support/terms/privacy/cookies/
community-guidelines/copyright/acceptable-use/recruitment-guidelines/
ai-policy/accessibility/status + dynamic article/category/policy slugs,
search, ticket history/conversation, bug/feature forms, policy history/
acceptance — all served by `/api/v1/help/*`, `/api/v1/support/*`,
`/api/v1/policies/*`, `/api/v1/status`, `/api/v1/privacy/cookies`.
What's-new/release notes: no backend exists and none is invented in B11 —
the tab is removed from navigation rather than fed fabricated releases
(documented; B12+ may add a real changelog). Report/appeal drawers wire to
B10 `/reports` + `/moderation-appeals` (already real).

## P30 → backend
Existing support view becomes the agent workspace (queue filters/detail/
assignment/notes/escalation/resolution) over `/api/v1/admin/support/*`;
new tabs inside the existing console layout for Help content
(categories/articles/FAQ/feedback), Policies (draft/publish/versions),
Status incidents and B11 analytics over `/api/v1/admin/help/*`,
`/api/v1/admin/policies/*`, `/api/v1/admin/status/*`,
`/api/v1/admin/help/analytics`. Denied states render from server 403s.

## Mock removal
`help.mock.ts` deleted; store keeps UI state only (view/dialog/drawer/
toast); every list/detail/mutation is server state via TanStack Query.
Guest = public DTOs only. No silent sample fallback for anyone.
