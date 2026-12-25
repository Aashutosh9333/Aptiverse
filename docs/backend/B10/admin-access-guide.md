# Admin Access Guide

Access is provisioned, never self-service. Roles: Super Admin (full,
dual-control bound), Platform Admin (day-to-day, no role management,
limited config/audit), Moderator (cases/content, case-bound temporary
suspension, assigned appeals), Support (tickets, limited views, no
enforcement), Auditor (read-only). Enrol TOTP immediately after
provisioning; sensitive actions ask for recent authentication (fresh
session ≤15 min or password). Every consequential action needs a
reason and is audited append-only. UI hiding is advisory — the server
decides. See permission-matrix.md for exact capabilities.
