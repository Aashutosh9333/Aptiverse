# Operations Runbook

Daily: check P30 overview + health probes; work moderation queue by
priority; review pending approvals (7-day expiry); run enforcement-
expiry and announcement-publish jobs; check failed job runs and retry.
Incidents: declare with severity/owner, record containment, update
timeline, resolve/close with reason. Access changes: super admin only,
MFA + recent auth, reason required; verify in audit. Config/flag
changes: reason + audit; sensitive keys need MFA. Exports: dual
approval, download promptly (TTL), never share reporter/internal data.
If MFA is not enrolled, high-risk actions stay disabled by design —
enrol TOTP, do not work around. Maintenance mode: blocks non-admin
writes; admin/auth/health/appeals remain available for recovery.
