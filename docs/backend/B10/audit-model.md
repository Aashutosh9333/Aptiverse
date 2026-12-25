# Audit Model

Append-only `AdminAuditLog`: DB trigger rejects UPDATE/DELETE
(integration-tested), hash-chained (`prevHash`/`hash`) under advisory
transaction lock 71010 with monotonic timestamps; `GET /admin/audit`
(full vs limited visibility; before/after only for full audit
permission) and `GET /admin/audit/verify` (checked count, brokenAt,
valid). Tamper-evident, explicitly NOT tamper-proof against a DB
superuser. Redactor strips secret-shaped keys and truncates long
strings; IPs masked. Never stores credentials, tokens, MFA secrets,
message bodies or unnecessary PII. Denied admin attempts are
best-effort audited. Server audit is authoritative; the frontend
`logAudit` is only a refresh trigger.
