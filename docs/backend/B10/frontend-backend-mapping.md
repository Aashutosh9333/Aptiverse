# B10 Frontend–Backend Mapping (audit, 24 Dec 2026)

## Baseline audited
- 148 Prisma models (B00–B09), unit 139 / integration 156 / e2e 54,
  OpenAPI 405 paths. Admin backend did not exist:
  `modules/admin/routes.ts` + `modules/reports/routes.ts` were 501 stubs.
- Only platform privilege was legacy `User.role = "admin"` (requireRole),
  used by org verification/suspension (B05/B06), curriculum implicit admin
  (B09) and reviewer-or-admin (B03). No RBAC tables, no moderation queue,
  `PortfolioReport`/`MessageReport` were accept-and-store only.
- P30 (`/admin`, OperationsConsolePage, 20 views) and P31
  (`/admin/reports/[reportId]`, ModerationCasePage, 8 tabs) were fully
  mock: `operations.mock.ts` / `moderation.mock.ts` fed Zustand stores;
  every mutation was local + a fake client-side audit entry. The P30 mock
  matrix had 5 roles incl. "Ops Engineer" and 13 capabilities with levels
  Full/Manage/Review/Limited/Restricted/Refer/Read/Scoped/Technical/None —
  this does **not** match the B10 authoritative matrix (below), so the
  matrix, role set and capability rows are reconciled server-side and the
  UI renders the server matrix. Design/layout/tokens/responsive/dark are
  preserved; only data wiring and role/capability vocabulary change.

## Authoritative matrix (B10) and level semantics
Roles: SUPER_ADMIN, PLATFORM_ADMIN ("Admin"), MODERATOR, SUPPORT_AGENT
("Support"), AUDITOR. Rows (Super/Admin/Moderator/Support/Auditor):
Dashboard Y/Y/Ltd/Ltd/Y · Users Y/Y/Ltd/Ltd/Read · Privileged roles
Y/-/-/-/Read · Permissions Y/-/-/-/Read · Orgs Y/Y/Ltd/-/Read · Reports
Y/Y/Y/Ltd/Read · Investigation Y/Y/Y/-/Ltd · Content removal Y/Y/Y/-/-
· Temp suspension Y/Y/Ltd/-/- · Permanent Approval/Approval/-/-/-
· Appeals Y/Y/Authorized/-/Read · Config Y/Ltd/-/-/Read · Audit
Y/Ltd/Ltd/-/Y.

- **Y (full)**: read + write within the row, subject to MFA/recent-auth/
  approval gates where the action is high-risk.
- **Limited (Ltd)**: scoped subset only, defined per row (permission-matrix.md):
  e.g. Moderator Users = read profile summary + warn/restrict via a case,
  no role/email/security fields, no direct suspension beyond temporary
  case-bound; Support Users = read basic account state, no enforcement;
  Admin Config = non-sensitive keys only; Admin/Moderator Audit = own-domain
  actions, no export; Auditor Investigation = read case metadata/timeline,
  no notes/evidence bodies; Support Dashboard/Reports = counts + tickets,
  reporter identity hidden.
- **Authorized** (Moderator Appeals): only appeals assigned to them or
  unassigned-and-claimable, and never an appeal of their own decision
  (independence rule); otherwise 403.
- **Read**: GET only, field-filtered DTO; every write 403. Auditor is
  read-only everywhere.
- **Approval**: may request + (a different authorized person) approve;
  execution only after dual approval. No single-actor permanent suspension.
- **-**: no access; endpoints 403 (existence of rows not leaked beyond
  generic forbidden).

## P30 view → backend
overview/analytics → GET /admin/overview, /admin/analytics (actual counts,
definitions in analytics-definitions.md) · users → /admin/users (+detail,
enforcement, roles) · organizations → /admin/organizations (+verification,
restriction; legacy POST endpoints preserved) · content → /admin/content
(curriculum/resource oversight, removal via moderation adapter) ·
engineering → /admin/engineering (B03 submissions/evidence read models;
revoke via decision, never direct delete) · hiring → /admin/hiring
(orgs/jobs read models; job removal via adapter) · moderation →
/admin/moderation/queue + cases · appeals → /admin/appeals ·
system-health → /admin/health (real probes, unavailable labelled) ·
incidents → /admin/incidents · background-jobs → /admin/jobs (allowlisted
processors + run history; no worker exists — operator-processed) ·
ai-usage → labelled unavailable until B17 (no fabricated usage; template
generation counts from B09 shown as such) · security-events →
/admin/security-events (B08 SecurityEvent read model, masked) · roles →
/admin/roles, /admin/permissions, /admin/role-assignments · audit-logs →
/admin/audit (+export via approval) · feature-flags → /admin/feature-flags ·
platform-settings → /admin/config (typed registry; secrets never) ·
announcements → /admin/announcements · support → /admin/support/tickets
(+ user-facing /support/tickets).

## P31 tab → backend
Overview/Reports/Evidence/Timeline/Internal Notes/Decision/Appeals/Audit →
GET /admin/moderation/cases/:id (one authorized aggregate: case, reports
(reporter-redacted by permission), evidence metadata, notes, decisions,
enforcement, appeals, timeline, audit slice, policies) + action endpoints
assign/claim/escalate/status/notes/evidence/decisions/approvals/enforcement
reverse/appeal decide. Route param is the case id (deep link); report ids
resolve to their case.

## User-facing surfaces
POST /reports (authorized targets), GET /reports/mine, POST
/moderation-appeals (suspended users may reach appeal endpoints only),
GET /moderation-appeals/mine, POST /support/tickets, GET /platform/config
(public subset), GET /platform/announcements (audience-filtered),
GET /platform/flags/evaluate (own evaluation only).

## Mock removal
Both mock files deleted; stores hydrate from server bootstrap/case
aggregate; mutations call the API then refetch (no optimistic enforcement
or permission changes); 401/403 shows an explicit gate, never sample data.
Demo role switcher removed — actor + permissions come from the server.
