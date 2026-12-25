# B18 Testing Plan (for coordinator final gate B18.66–68)

Part 3 did NOT run full regression (by instruction). This plan is the
sequential, clean-environment run the coordinator executes once.

## Environment prerequisites
- Node ≥22, pnpm 10.12.1 (corepack), frozen lockfile install.
- PostgreSQL 16 + PostGIS (compose.yaml), `prisma generate`,
  `prisma validate`, `migrate deploy` (incl. B18 migrations
  `20270101000000_b18_execution_lease_index`, `20270102000000_b18_outbox`),
  seed twice (idempotency).
- `NODE_OPTIONS=--max-old-space-size=4096` for API typecheck on small RAM.
- No production secrets; execution + AI gates OFF (default), demo mode
  only where explicitly labelled.

## Order (stop and triage on first red; do not stack fixes blind)
1. `pnpm install --frozen-lockfile` → `pnpm audit` (record, triage).
2. Typecheck all workspaces (`pnpm typecheck`) + `pnpm lint`.
3. Web production build (`next build`); record First Load table vs
   phase-14 numbers (shared 103 kB, studio topic 159 kB).
4. Unit: `pnpm test` (~605 cases total across suites counted in B18).
5. Integration: `pnpm test:integration` against the seeded DB
   (B01–B16 + auth/rate-limit/seed-idempotency). B12 community is the
   weakest-verified module — its suite must be green, not skipped.
6. E2E: build web, `pnpm test:e2e` (Playwright, API+DB up, seeded).
7. Manual smoke (30 min): guest landing → register → learn path →
   workspace note (Rich Text loads lazily) → project claim → review →
   portfolio publish → public `/p/<handle>` + sitemap/robots check →
   jobs apply → inbox message → settings theme dark/light → admin login.
   Offline: DevTools offline → banner appears; reconnect → clears.
8. Responsive/dark spot-check: 360/768/1280 on home, learn, community,
   studio editor, admin; dark via toggle + stored choice reload.
   (Part-3 automated matrix: 172 loads, 0 overflow — rerun script
   approach in phase-15 if routes changed.)
9. Load smoke only: `node scripts/load-smoke.mjs` vs local API;
   k6 (`tests/load/`) only against staging, never production.
10. Backup/restore drill on the test DB (phase-19) + health probes
    `/health/live` 200, `/health/ready` 200 with DB, 503 without.

## Pass criteria for verdicts
- READY (staging/pilot): steps 1–8 green, no P0/P1 open in
  acceptance-matrix.md, gated features labelled in UI.
- Any red in 2/4/5/6, or unlabelled stub/simulation reachable by users,
  = INCOMPLETE until fixed and re-run from the failed step.
- Production verdict additionally requires phase-22 provisioning,
  phase-23 legal review, observability + backup drill evidence —
  none of which B18 code alone can satisfy.

## Regenerating part-3 audits
- Handler-less buttons: grep `<button` blocks lacking
  `onClick|type="submit"|disabled` under `apps/web/src` (115 → ~90
  after part-3 fixes; recount at gate).
- Bundle: `next build` route table. Contrast: token table in phase-15.
