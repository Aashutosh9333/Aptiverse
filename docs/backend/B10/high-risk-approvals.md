# High-Risk Approvals (dual control)

Kinds: permanent_suspension, privileged_role, platform_config,
admin_export, retention_change. Request/review/approve/reject/cancel/
expire (7 days)/execute with MFA + recent auth on both sides, immutable
params verified by canonical-JSON SHA-256 hash (survives JSONB key
reordering), self-approval blocked, idempotent execution,
executed/failed states, full audit. Honest limitation: config/retention
approval execution is recorded-only where the underlying change is
applied through its own audited endpoint; the approval record does not
silently mutate config.
