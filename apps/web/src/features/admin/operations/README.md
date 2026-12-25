# P30 — Operations Console

Centralized administration: users, organizations, content, engineering reviews,
hiring, moderation, system health, incidents, background jobs, AI usage,
security events, roles/permissions, audit logs, feature flags, platform
settings, announcements and support. Route: `/admin`.

**Honest state:** sample/fictional data only — metrics are NOT live monitoring.
Mutations are simulated in a Zustand store; every admin action appends to the
in-page audit log (Audit Logs view). Services in `services/` hold typed
endpoint contracts (`/api/v1/admin/…`) behind `NEXT_PUBLIC_ADMIN_API=1`.
Demo role switcher gating is advisory; the server must enforce RBAC,
recent-auth and audit on every admin API. Moderation investigation detail is
P31 (`/admin/reports/[id]`); user-facing help is P32.
