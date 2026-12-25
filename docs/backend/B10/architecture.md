# B10 Architecture

Modules (Route → middleware → thin handler → service → Prisma, B00 standard):
`authorization` (RBAC core), `audit` (append-only hash chain), `admin`
(users/orgs/roles/content/engineering/hiring/security-events), `moderation`
(taxonomy, cases, decisions, enforcement adapters), `reports`
(user-facing reports/appeals/support), `platform-config`, `feature-flags`,
`announcements`, `security-incidents`, `operations` (health, jobs,
approvals, exports, support queue, P30 bootstrap). Existing domains are
orchestrated, never bypassed: suspension reuses B08 account state, job
removal pauses via B05 status history, curriculum removal archives via B09
editorial status, evidence revocation via B03 visibility, messaging
restriction is checked inside the B07 send service (REST + Socket.IO).
No unrestricted CRUD, DB, SQL or shell surface exists. P30/P31 are
server-hydrated with explicit 401/403/error gates and no sample fallback;
mutations call the API then refetch (never optimistic enforcement).
