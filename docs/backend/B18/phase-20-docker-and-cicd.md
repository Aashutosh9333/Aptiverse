# B18 Phase 20 — Docker & CI/CD

## Verdict
**Dockerfiles + hardened CI IMPLEMENTED as config; image builds are
verified by CI, not in the B18 sandbox (no Docker daemon). Deploy
pipeline is an approval-gated template — nothing deploys.**

## Docker
- `apps/api/Dockerfile`, `apps/web/Dockerfile`: multi-stage, Node 22
  slim, corepack pnpm, `--frozen-lockfile`, manifests-first layer
  caching, `pnpm deploy --prod` runtime, non-root `node` user,
  `HEALTHCHECK` (API on `/api/v1/health/live`). Worker = API image with
  `node dist/worker.js` + `WORKER_ENABLED=true`. Root `.dockerignore`
  excludes node_modules/.next/dist/.env*/docs/tests/.data.
- Caveats: web uses `next start` (standalone output not enabled —
  enabling it shrinks the image; do it with a build test). Pin base
  images by digest once a registry/CI cache exists. First CI docker
  job result is the verification; fix-forward if `pnpm deploy` layout
  differs.

## CI (`.github/workflows/ci.yml`)
Existing check + e2e jobs kept (frozen install, prisma validate/
generate, lint, typecheck, unit, integration on PG service, build,
Playwright). Added: top-level `permissions: contents: read`
(least privilege), `supply-chain` job (pnpm audit **report-only** until
triaged — flipping to blocking is a launch item, not assumed clean;
gitleaks secret scan; CycloneDX SBOM artifact), `docker` job building
both images (no push). Action pinning by SHA is still open (major tags
today) — pin when Dependabot for actions is enabled.

## CD (`.github/workflows/deploy.yml`)
Manual `workflow_dispatch` only; typed `DEPLOY` confirmation; GitHub
Environment (staging/production) required reviewers = approval; fails
fast unless repo variable `DEPLOY_ENABLED=true`; verify step
(typecheck+unit) then an explicit "no release target configured" failure.
Release order + rollback rules are documented in the workflow and
phase-21. No secrets, registry or hosting account were created.
