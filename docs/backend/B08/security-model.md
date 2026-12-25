# B08 Security Model
AuthN/Z: session identity only, owner-scoped queries, strict allowlists
(role/banned/verification/evidence/reviewer/security flags rejected),
recent-auth for password/email/MFA/session-revoke/disconnect/export/
deactivation/deletion, rate limits on auth/sensitive routes, CSRF/origin
via B00 + Better Auth, secure cookies. Secrets: never in DTOs, exports,
logs, frontend storage or security-event metadata (allowlist + masked IP).
Takeover defences: explicit-only OAuth linking, no different-email merge,
last-method unlink guard, 2FA lockout, session revocation + socket
disconnect, enumeration-safe reset. Privacy enforced in SQL/DTO, not UI.

## Explicit limitations
- Email delivery requires Resend (`RESEND_API_KEY` + `EMAIL_FROM`); Google/GitHub
  OAuth requires their client id/secret env. Unconfigured = labelled unavailable,
  never simulated. Push, passkeys, phone and LinkedIn are not implemented.
- No background scheduler: digest/quiet-hours delivery and deletion processing
  need an operator cron (admin endpoint provided); export expiry is lazy.
- Single-instance assumptions inherited from B00-B07: in-memory rate limits,
  lifecycle cache (30s), Socket.IO presence. Redis/object storage/malware
  scanning are production gates. No independent security audit or legal
  compliance claim is made.
