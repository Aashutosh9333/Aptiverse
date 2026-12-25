# B18 Phase 7 — Application Security (OWASP-oriented)

## Already in place (verified)

- API: helmet with `default-src 'none'` CSP, `frame-ancestors 'none'`,
  no-referrer, same-site CORP; CORS explicit allowlist with credentials
  (never wildcard; localhost origins only outside production); 1 MB JSON
  body cap; `x-powered-by` disabled; central error handler (generic 500 in
  production, Prisma errors mapped, no stack leakage); request-id +
  structured logging with key-based redaction; in-memory sliding-window
  rate limits (general/auth/sensitive/search/messaging + per-module).
- Input validation: Zod at route boundaries (64 parse sites + shared
  schemas), strict allowlists on sensitive modules, length caps.
- SSRF posture: server never fetches user-supplied URLs; research provider
  base URLs are operator env only; user links pass `isSafeExternalUrl`.
- Uploads: module-local caps, CSP `default-src 'none'; sandbox` on file
  serving paths found in applications/curriculum/messaging.

## Fixed in part 1

1. **Web security headers** (was: none). `apps/web/next.config.ts` now
   sends nosniff, `X-Frame-Options: DENY`, strict-origin-when-cross-origin
   referrer, Permissions-Policy (camera/mic/geolocation/payment off),
   CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none';
   form-action 'self'`, and HSTS in production only. Deliberately no
   `script-src` yet — Next/Monaco inline needs nonce plumbing (open below).
2. **Cache-Control for bearer clients** + `Vary: Cookie, Authorization,
   Origin` on authenticated/auth responses (was cookie-presence only).
3. **Error-envelope spoofing** via detail-key collision (phase-05).
4. **Logger free-text scrubbing**: credential-bearing URLs and Bearer
   tokens are redacted inside string values and error messages, not just
   by key name. (Dev email logging still shows OTP/reset links locally by
   design; production never logs them — unchanged, keep it that way.)
5. **`isSafeExternalUrl` gaps**: CGNAT 100.64/10, 192.0.0/24, 198.18/15,
   240/4, `*.internal`, `metadata.google.internal`, IPv6 `::`,
   IPv4-mapped loopback/private forms now rejected.
6. **Sanitizer widening**: svg/math/iframe/object/embed/form/base/link/
   meta/title/textarea/noscript/template tags stripped; event handlers
   without preceding whitespace (`<svg/onload=`) caught. Still not a
   substitute for a real HTML sanitizer (phase-03).
7. **Health disclosure, env fail-fast, auth-cache bounds, optional-auth
   lifecycle, notes/enrollment/AI auth** — phases 05/06.

## Open (ranked)

1. **Full CSP with nonces** for the web app (script-src/style-src/
   connect-src incl. Socket.IO + Monaco workers). Needs Next nonce
   plumbing and e2e verification; do not bolt on `'unsafe-inline'`
   script-src as a shortcut.
2. **CSRF**: cookie auth + SameSite=Lax + CORS allowlist + single-origin
   proxy is the current defence; Better Auth origin checks apply on auth
   routes. State-changing API routes rely on SameSite + content-type.
   Document this explicitly and add a negative test (cross-origin form
   POST) to the regression gate.
3. **Rate limiting is per-instance in-memory** (phase-02) and the general
   limiter keys by IP pre-auth. Redis-backed limiting is a scale gate,
   not a launch blocker for single-instance.
4. **`dangerouslySetInnerHTML`**: exactly 1 use — JSON-LD on public
   portfolio with `<` escaped to `\u003c`. Acceptable; keep it the only one
   and covered by review.
5. **localStorage**: 29 references (UI prefs, demo/local state, help).
   Audit that no tokens/session material are stored there (session is
   cookie-based); demo data must stay labelled.
6. **Dependency vulnerabilities unknown** until `pnpm audit` runs in CI
   (phase-03). Supply-chain: frozen lockfile in CI is verified; add
   audit + SBOM + Dependabot/Renovate decision in part 2/3.
7. Webhook surface: GitHub webhook is a 501 stub — keep it stubbed until
   signature verification exists (phase-03).
