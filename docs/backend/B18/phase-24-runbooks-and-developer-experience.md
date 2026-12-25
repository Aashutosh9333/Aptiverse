# B18 Phase 24 — Runbooks & Developer Experience

## Runbooks (skeletons — fill contacts/thresholds at deploy time)
**API down / ready=503:** check host status → `/health/live` vs
`/health/ready` (live ok + ready 503 = DB) → DB provider status →
recent deploy? roll back release (phase-21) → logs by `requestId`.
**DB unavailable:** do not restart-loop API (liveness stays green);
check provider/pooler/connection limits; if data loss suspected, stop
writes (maintenance mode, B10 config) and start phase-19 restore.
**Worker backlog / dead letters:** count `OutboxEvent` by status;
inspect `lastErrorCode`; fix cause; replay dead rows by setting
`status='pending', attempts=0` for specific ids only; never bulk-replay
unknown topics. **Email failing:** provider status, domain/SPF/DKIM,
quota; OTP fallback messaging to users; never log codes.
**Storage errors:** bucket/keys/endpoint, `STORAGE_DRIVER`; uploads
fail closed; downloads of unscanned files staying blocked is correct.
**Suspected breach / secret leak:** rotate secret first, revoke
sessions, preserve logs/audit, maintenance mode if needed, notify per
phase-23 procedure (legal review), post-incident note within 72 h.
**Abuse/spam wave:** tighten rate-limit env, registration config off,
moderation queue (B10), preserve evidence before deletion.

## Developer experience
Windows PowerShell quickstart stays in README (corepack → frozen
install → env copies → `docker compose up -d` → generate/migrate/seed →
`pnpm dev`). Additions from B18 part 2:
```powershell
# Worker (separate terminal; optional locally)
$env:WORKER_ENABLED="true"; pnpm --filter @aptiverse/api worker
# Backup / restore drill
$env:DATABASE_URL="postgresql://..."; .\scripts\backup-db.ps1
# Bounded load smoke (API running)
node scripts/load-smoke.mjs http://localhost:4000 200 10
# Health probes
Invoke-RestMethod http://localhost:4000/api/v1/health/live
Invoke-RestMethod http://localhost:4000/api/v1/health/ready
```
Rules that keep DX honest: frozen lockfile always; `prisma generate`
after schema changes; typecheck needs
`NODE_OPTIONS=--max-old-space-size=4096` on small machines (part-1
finding); never commit `.env`/backups; new infra capability = adapter +
env gate + health label + doc, in that order.
