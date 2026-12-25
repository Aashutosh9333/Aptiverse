# B00.15 Testing Report (Critical)
Actual runs 24 Dec 2026 (sandbox, embedded Postgres 5433, dev+test DBs):
- Unit: 26/26 PASS (was 4 pass + 2 skipped; gated phase2 file replaced by real integration suite).
- Integration: 34/34 PASS, run twice by slice D + once coordinator solo. Covers auth lifecycle, authz (cross-user/reviewer/self-review/evidence), integrity (duplicate claim/evidence, revision conflict, seed idempotency), API infra (404/malformed/pagination/429), full contribution→review→evidence workflow. Isolated aptiverse_test DB, guard refuses dev-named DB (verified).
- E2E: 5/5 PASS (Playwright chromium, demo mode — API not running during e2e; connected journey covered by integration suite instead).
- Typecheck (8 turbo tasks incl. 6 packages) PASS; lint PASS; production build PASS (43 routes); prisma validate/format/generate PASS; migrate deploy dev+test PASS; seed twice PASS.
- NOT VERIFIED: pnpm audit (registry unreachable), responsive/dark re-check this phase (no UI changes beyond AuthPanel messages; prior 168/168 matrix stands), Resend/OAuth live flows (unconfigured by design), CI execution on GitHub (YAML validated locally only).
