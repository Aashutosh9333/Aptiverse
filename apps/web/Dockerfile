# B18 phase 20 — Web image (Next.js). Build from repo root:
#   docker build -f apps/web/Dockerfile .
# API_ORIGIN is a RUNTIME env (rewrites proxy /api/* to the API); set it
# to the API's internal/public origin. Not build-verified in the B18
# sandbox (no Docker daemon); CI docker job builds it on every push.
# Next standalone output is not enabled (next.config.ts), so the runtime
# stage carries the workspace build output + production deps.

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS build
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
RUN pnpm install --frozen-lockfile --filter @aptiverse/web...
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/web apps/web
RUN pnpm --filter @aptiverse/web build \
 && pnpm deploy --filter @aptiverse/web --prod /prod/web \
 && cp -r apps/web/.next /prod/web/.next \
 && cp apps/web/next.config.ts /prod/web/next.config.ts

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build /prod/web ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["./node_modules/.bin/next", "start", "-p", "3000"]
