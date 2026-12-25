# B18 Phase 22 — Hosting: Zero-Cost Pilot vs Production-Full

## Verdict
**Config documented; nothing provisioned, purchased or published.**
Free-tier limits below are **NOT verified in B18 part 2** (they change
often) — every limit must be re-checked on the provider page at signup
before committing. Architecture constraints marked [arch] are ours and
hold regardless of pricing.

## Topology constraint [arch]
Single origin: web proxies `/api/*` (incl. Socket.IO polling) to the API
via Next rewrites (`API_ORIGIN`). Cookies stay host-only. WebSocket
upgrade needs a proxy/host that forwards upgrades; polling fallback
works through rewrites. Exactly **one API instance + one worker** until
Redis (cache/rate/presence) and the socket adapter are real (phase-08/11).

## Zero-cost pilot (validate with a few users, no real-data promises)
| Piece | Candidate | Config | Known limits to verify |
|---|---|---|---|
| Web | Vercel Hobby | root `apps/web`, build `pnpm --filter @aptiverse/web build`, env `API_ORIGIN=https://<api-host>` | bandwidth/build minutes; Hobby is non-commercial per terms — verify |
| API + worker | Render free web service (API) — worker needs a second service (paid on most hosts) or run worker on the same box via Docker host | Docker `apps/api/Dockerfile`, health `/api/v1/health/ready`, env from `.env.example` | free instances sleep/spin down, ephemeral disk [arch: uploads break], no persistent worker — verify |
| DB | Neon free Postgres | `DATABASE_URL` with `sslmode=require`, pooled connection string for API | storage/compute caps, branch limits, PITR window — verify |
| Files | Cloudflare R2 free tier | `STORAGE_DRIVER=s3`, endpoint `https://<account>.r2.cloudflarestorage.com`, region `auto`, private bucket | storage/ops caps, egress terms — verify |
| Email | Resend free tier | verified domain required for real sending | daily/monthly caps — verify |
| Redis | Upstash free tier (optional at pilot) | `REDIS_URL=rediss://…` + install `redis` pkg | command caps — verify |

Pilot honesty: sleeping API = cold starts; ephemeral disk = no local
uploads; single instance; execution/AI still gated off. Label the pilot
as such to users; do not collect data you cannot back up (phase-19).

## Production-full (when users/revenue justify)
Paid always-on API + worker (Render/Railway/Fly/VM with Docker),
managed PG with PITR + connection pooling (PgBouncer/Neon pooler),
Redis (Upstash/managed), R2/S3 + malware scanning, verified email
domain + webhooks, error tracking + uptime + log drain, staging env
mirroring prod, custom domain + TLS (below), backups off-host.
Code execution still needs separate isolated compute (phase-12) — it is
not part of either tier until provisioned and verified.

## Exact env wiring (either tier)
API: `NODE_ENV=production APP_ENV=production APP_RELEASE=<git sha>
DATABASE_URL BETTER_AUTH_SECRET(32+) BETTER_AUTH_URL=https://<web-domain>
WEB_ORIGIN=https://<web-domain> TRUST_PROXY=<hop count>
STORAGE_DRIVER=s3 S3_* WORKER_ENABLED=true (worker service only)
RESEND_API_KEY EMAIL_FROM`. Web: `API_ORIGIN=https://<api-host>`.
Migrations: one-off `pnpm db:migrate:deploy` before first boot and per
release (phase-21 order). Seed demo accounts: never in production.

## Domain / TLS (no purchase made)
Register domain → DNS: web `A/CNAME` to host, `api.` subdomain if API is
split out, email SPF/DKIM/DMARC records (phase-11), CAA record. TLS via
host-managed certificates (Vercel/Render) or Caddy/Let's Encrypt on a
VM; HSTS already sent by web in production; force https redirects at
the edge; `BETTER_AUTH_URL`/`WEB_ORIGIN` must match the final https
origin exactly or auth cookies break.
