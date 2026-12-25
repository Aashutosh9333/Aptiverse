# B18 Phase 6 — Authentication / Authorization

## Better Auth lifecycle (audited in `lib/auth.ts`, `middleware/auth.ts`)

- Better Auth **1.7.31 exact pin**; guest-first anonymous + Google +
  GitHub (`read:user`) + email OTP (5 min, 3 attempts) + email/password
  (8–128 chars, scrypt via Better Auth, reset 1 h single-use, sessions
  revoked on reset). TOTP 2FA with verification-on-enable and lockout
  (10 fails / 15 min). Session 7 days, daily refresh, 15-min fresh-age
  for sensitive ops. Cookies httpOnly, SameSite=Lax, Secure in production.
- Account linking: implicit linking disabled (takeover guard), explicit
  linking only, cannot unlink all. Email change requires old-address
  confirmation. Better Auth immediate delete disabled — B08 lifecycle
  state machine (deactivation/deletion grace) owns it.
- Identity only from session; role is server-side (`input: false` on the
  additional field); suspension (B10) and lifecycle (B08) gates run in
  `requireAuth`; security events recorded on login/OAuth/password reset.
- **Known conflict (unchanged, founder decision pending):** blueprint
  guest-first zero-password vs Phase-2 email/password. Both are live in
  code. B18 does not resolve this; production auth policy must pick the
  governing model before launch (password policy, OTP-only, or both).

## Fixed in part 1

1. **Unauthenticated notes CRUD locked down** (Critical, phase-01):
   session + owner scope + caps + sanitization on legacy workspace notes.
2. **Fake unauthenticated enrollment** → authenticated real write.
3. **AI endpoints require auth** before returning 503 (no anonymous
   probing of a future provider surface).
4. **Optional-auth lifecycle gap**: deactivated/deletion-pending users
   were still treated as authenticated on optional-auth (personalised)
   endpoints. Now downgraded to guest there; `requireAuth` behaviour
   unchanged (Settings-only).
5. **Unbounded ban/lifecycle caches** → capped at 10,000 entries with
   oldest-first eviction.
6. **Env fail-fast**: production now rejects `DEMO_MODE=true`,
   `BETTER_AUTH_SECRET` < 32 chars, execution provider without URL, and
   non-https execution provider URL. `TRUST_PROXY=true` and
   test-fixture-in-prod now warn loudly at boot.

## RBAC / tenant matrices (summary; detail in B10/B14 docs)

- Platform roles: 5-role matrix (B10) with permission-guarded admin
  routes (`guard("admin.…")`), dual-control approvals, MFA + recent-auth
  for high-risk actions, append-only audit, no public admin signup
  (provision via CLI). Route-level `requireRole/requireReviewer` covers
  reviewer surfaces; ownership checks (`assertOwnerOrRole`, owner-scoped
  queries) cover user resources.
- Tenant surfaces: organizations/institutions/cohorts scope by membership
  rows; practice sessions carry org/cohort/job fields but full
  cohort/recruiter assignment remains partial (B16 limitation, unchanged).
- Static evidence: `requireAuth` referenced 597 times, `optionalAuth`
  111, role guards 33+ across API source. That is coverage evidence, not
  proof — the coordinator regression must include negative tests
  (cross-user, cross-tenant, suspended, deactivated, anonymous-vs-full)
  per module. Part 1 added no new authz tests.

## Open (ranked)

1. **Fail-open gates on DB error**: `isSuspended`/`lifecycleStateOf`
   return "not banned/active" if the DB read throws. Session lookup itself
   needs the DB, so practical exposure is narrow, but the choice should be
   explicit and tested; consider fail-closed for admin routes.
2. **Per-account credential throttling** relies on IP rate limiting
   (20/15 min on credential paths) + Better Auth internals; there is no
   per-account lockout for password sign-in (2FA lockout exists). Decide
   before public launch; NAT/shared-IP false positives are the trade-off.
3. **Anonymous→full account linking** (`onLinkAccount` is a no-op):
   guest data migration on upgrade is undefined. Define what carries over
   (notes, progress, practice) before promoting guest-first flows.
4. Session/OTP cleanup, security-event retention: no scheduler
   (phase-04).
