# B08 API Reference
Canonical tables: `docs/api/api-reference.md` (B08 section) and
`docs/api/openapi.yaml` (Settings tag, 329 paths total). Bootstrap
`GET /api/v1/me/settings`; category PATCH
`/api/v1/me/settings/:category` (general, appearance, localization,
accessibility, privacy, notifications, notification-schedule, messaging,
learning, developer, career); security/data/lifecycle/blocked/organizations
under `/api/v1/me/settings/*`; public
`POST /api/v1/settings/password/reset-request`; admin
`POST /api/v1/admin/account-deletions/process`; notifications
`/api/v1/notifications*`. Errors: 401 unauthenticated, 403
ACCOUNT_REQUIRED/REAUTH_REQUIRED/lifecycle gates, 404 owner-scoped
not-found, 409 VERSION_CONFLICT/state, 422 validation/allowlist, 429 rate
limits. Official Better Auth endpoints remain under `/api/auth/*`
(sign-in, link-social, two-factor verify, sign-out).
