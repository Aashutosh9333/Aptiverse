# B18 phase 20 — API image (also runs the worker: same image, command
# override `node apps/api/dist/worker.js` with WORKER_ENABLED=true).
# Build from repo root:  docker build -f apps/api/Dockerfile .
# Multi-stage, frozen lockfile, non-root, healthcheck on liveness probe.
# NOTE: not build-verified in the B18 sandbox (no Docker daemon there);
# CI builds it on every push (docker job) — that is the verification.

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS build
# Manifests first for layer caching; frozen install = reproducible deps.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/runner/package.json apps/runner/
COPY packages/api-contracts/package.json packages/api-contracts/
COPY packages/config/package.json packages/config/
COPY packages/database/package.json packages/database/
COPY packages/types/package.json packages/types/
COPY packages/ui/package.json packages/ui/
COPY packages/validation/package.json packages/validation/
RUN pnpm install --frozen-lockfile --filter @aptiverse/api...
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/api apps/api
# Prisma client generation needs the schema; no DB connection required.
RUN pnpm --filter @aptiverse/api db:generate \
 && pnpm --filter @aptiverse/api build \
 && pnpm deploy --filter @aptiverse/api --prod /prod/api

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /app
# pnpm deploy output: dist + production node_modules (incl. Prisma client).
COPY --from=build /prod/api ./
COPY --from=build /repo/apps/api/prisma ./prisma
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/v1/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
