# B08 Testing Report
- Unit `tests/unit/b08-settings.test.ts` (13): registry ownership/no
  duplicates, defaults/essential, category mapping, quiet hours overnight/
  DST, IANA validation, IP masking/UA.
- Integration `tests/integration/b08-settings.test.ts` (23): bootstrap
  defaults/idempotency, guest rejection, mass assignment + version
  conflict, category persistence/validation, profile/handle sync, search
  discoverability + location masking + private 404, essential category,
  quiet hours, notifications owner-scope, messaging prefs + blocked,
  enumeration-safe reset, password change revoking others (cookie
  forwarding), email guards, sessions/no-token/revoke/stale-reauth,
  connected unconfigured, security-event cursor, real TOTP enrol/verify/
  login challenge/backup-code/regenerate/disable, export JSON/CSV/
  owner-only/secret-free/expiry/delete, organizations no tokens,
  deactivate/gate/reactivate, deletion cancel + due processing
  (tombstone/anonymize/transfer).
- E2E `tests/e2e/b08-settings.spec.ts` (5): guest state, signed-in
  sections, theme persistence, passkey-unavailable + real 2FA dialog,
  mobile overflow. Network-fulfilled per B01-B07 pattern.
Email/OAuth are unconfigured in test env and asserted as such; TOTP is
real Better Auth, not mocked. Full-suite counts: see completion-report.md.
