# Deployment

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Local: EXECUTION_PROVIDER=disabled default; optional self-hosted Judge0/Piston + pnpm --filter @aptiverse/runner dev. Production: Vercel/Render/Neon insufficient alone for secure arbitrary code; separately provisioned isolated compute + runner + monitoring required before enabling. PowerShell: set env in apps/api/.env, docker compose up -d, pnpm db:migrate:deploy, pnpm db:seed, pnpm dev; runner in second terminal.
