# B08 Implementation Plan (executed)
1. Audit P27 + Better Auth 1.7.31 installed plugins (two-factor official).
2. DB: 11 additive models (115→126) + `User.twoFactorEnabled`, CHECKs,
   idempotent backfill in migration `20261224800000_b08_settings_privacy_security`.
3. Backend `modules/settings/{core,routes,security,export,lifecycle}.ts` +
   real `modules/notifications/routes.ts`; cross-domain enforcement in
   search, public profile/snapshot, messaging eligibility, notify helpers,
   auth lifecycle gate.
4. Frontend P27 rewrite on bootstrap DTO; optimistic low-risk patches with
   rollback; security operations server-confirmed only; real TOTP QR
   (`qrcode.react`, client-side so the secret never leaves the device).
5. Tests unit/integration/e2e; OpenAPI/contracts/docs.
Decisions: password min length stays 8 (existing users/tests); Better Auth
user deletion disabled (B08 lifecycle owns deletion, no blind cascade);
account linking explicit-only (`disableImplicitLinking`, no trusted
providers, different-email linking off, last method cannot be unlinked);
session tokens never leave the server (frontend sends session id).
