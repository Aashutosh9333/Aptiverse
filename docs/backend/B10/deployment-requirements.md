# Deployment Requirements

1. `prisma migrate deploy` (includes B10 migration + audit trigger).
2. Seed (roles/permissions/flags/config idempotent).
3. Provision first super admin via env CLI (role-provisioning.md);
   enrol TOTP before any high-risk action.
4. No new runtime secrets; provisioning env vars are operator-time only.
5. Schedule operator job runs externally (enforcement-expiry,
   announcement-publish, export-expiry, account-deletion-due) until a
   worker exists.
6. Production exports need object storage + backup; audit table needs
   backup/retention policy; DB superuser can still tamper (hash chain
   detects, does not prevent).
7. Redesign export-download password transport before public exposure.
