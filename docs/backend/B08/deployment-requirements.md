# B08 Deployment Requirements
PostgreSQL migration deploy + seed; persistent private volume for
`EXPORT_STORAGE_DIR` (and media); Resend + Google/GitHub env for those
flows; operator cron for deletion processing (and future digest/quiet
delivery); HTTPS for secure cookies/OAuth callbacks. Production gates
before real user data: Redis (rate limit/cache/presence), object storage
+ malware scanning for uploads/exports, backup system with deletion path,
independent security review. B09-B17 boundaries: future modules must read
preferences/privacy through B08 rows/APIs, respect lifecycle state and
notification categories, and AI features get no unrestricted access to
settings/security/export data — consent is per-feature and revocable.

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
