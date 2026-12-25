# B08 Architecture
Route → requireAuth (+ lifecycle gate) → strict Zod allowlist → service →
Prisma transaction → safe DTO. Settings module owns preferences/privacy/
notifications/developer/export/lifecycle; it delegates password/MFA/OAuth/
sessions to official Better Auth server APIs (with Set-Cookie forwarding so
session rotation survives), profile/portfolio to B04, messaging/blocked to
B07, organizations to B06 rows. Bootstrap `GET /me/settings` is one bounded
read (parallel queries, no N+1); category PATCH returns the fresh bootstrap.
Optimistic concurrency via per-row `version`. Security events are
append-only with a metadata allowlist. Global sync: AppShell applies account
theme/font-scale/contrast on load (account > device > system), theme toggle
writes through when signed in, cross-tab via storage event; Monaco surfaces
consume developer preferences via `lib/editor-preferences.ts`; privacy and
lifecycle changes are enforced server-side immediately (public DTO cache
TTL ≤60s for shared caches, documented in privacy-model.md).
