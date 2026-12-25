# B08 Frontend–Backend Mapping (P27 audit)
Initial state: P27's 17 sections were entirely sample/mock/simulated
(`settings.mock.ts`, persisted Zustand sample prefs, fake password/2FA/
passkeys/sessions/OAuth/export/deletion, service files pointing at
nonexistent contracts). All of it was removed; P27 is server-backed.

| P27 section | Backend owner | Endpoint(s) |
|---|---|---|
| Account & Profile | Better Auth + B04 | GET/PATCH `/me/settings[/general]`, PATCH `/me/handle`, media avatar |
| Password & Authentication | Better Auth 1.7.31 | `/me/settings/security/password/*`, `two-factor/*`, email `*` |
| Sessions & Devices | Better Auth Session | `/me/settings/security/sessions*` |
| Security Activity | B08 SecurityEvent | `/me/settings/security/events` |
| Appearance | B08 UserPreference | PATCH `/me/settings/appearance` |
| Language & Accessibility | B08 UserPreference | PATCH `localization` / `accessibility` |
| Learning Preferences | B08 LearningPreference (B01 goals untouched) | PATCH `learning` |
| Career Preferences | B08 CareerPreference + B05/B06 | PATCH `career` |
| Privacy & Visibility | B04 profile/portfolio + B08 PrivacyPreference | PATCH `privacy` |
| Notifications | B08 NotificationPreference/Schedule | PATCH `notifications`, `notification-schedule`; GET `/notifications` |
| Messaging Preferences | B07 MessagingPreference | PATCH `messaging` (delegates to B07 service) |
| Blocked Users | B07 UserBlock | `/me/settings/blocked*` |
| Connected Accounts | Better Auth Account | GET/DELETE `connected-accounts*`, official `/api/auth/link-social` |
| Authorized Integrations | none | labelled unavailable, empty state |
| Organizations | B06 rows (read + leave) | `/me/settings/organizations*` |
| Data & Export | B08 DataExportRequest | `/me/settings/data/exports*` |
| Account Management | B08 AccountLifecycle | `/me/settings/lifecycle/*` |

One owner per field: see settings-registry.md (generated from
`SETTINGS_REGISTRY` in `apps/api/src/modules/settings/core.ts`).
Guest/anonymous: 403 ACCOUNT_REQUIRED; only the non-sensitive theme choice
stays device-local. No silent mock fallback on authenticated failure.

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
