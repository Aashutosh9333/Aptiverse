# B18 Phase 21 — Environments, Releases, Feature Gates

## Environments
| Env | Purpose | Data | Notes |
|---|---|---|---|
| local | dev (Windows PowerShell flow, phase-24) | seed/demo only | `APP_ENV=local`, demo mode allowed |
| staging | pre-prod verification, load tests, restore drills | synthetic only, never prod copies with PII | `APP_ENV=staging`, same config shape as prod |
| production | real users | real | `APP_ENV=production`, `NODE_ENV=production`, demo refused, secrets from host manager |

Config is env-only (12-factor); `.env.example` files document every
variable; fail-fast validation names offenders without values. Secrets
never in git/images/logs; rotate on exposure (the part-1 admin-password
and pasted-token incidents stay open until rotated — launch checklist).

## Releases
- Version = git SHA in `APP_RELEASE`; image tags immutable (SHA, never
  `latest` in prod). Changelog per release from merged PRs.
- DB migrations: expand → deploy → contract; every migration backward-
  compatible with the previous release so app rollback never needs a DB
  rollback. `prisma migrate deploy` runs once per release (not per
  instance) after a backup snapshot.
- Rollback: redeploy previous image/release; feature-flag off first for
  behavioural regressions; DB restore only via phase-19 drill procedure.
- Approval: production deploy requires GitHub Environment reviewer
  (phase-20); staging auto-verifies, never auto-promotes.

## Feature gates matrix (honest states)
| Gate | Mechanism | Default | Reality |
|---|---|---|---|
| B17 AI | code + `ai_tutor` flag | off | 503 `AI_UNAVAILABLE`; flag cannot create a provider |
| Code execution | `EXECUTION_PROVIDER=disabled` | off | 503 `EXECUTION_UNAVAILABLE`; needs isolated provider |
| Redis cache | `REDIS_URL` | unset | memory single-instance |
| Object storage | `STORAGE_DRIVER` | local | local refused in prod by adapter; legacy paths pending cutover |
| Malware scan | `MALWARE_SCAN_PROVIDER` | none | unscanned not downloadable in prod |
| Worker | `WORKER_ENABLED` | false | operator-processed jobs |
| Socket scaling | `SOCKET_REDIS_ADAPTER` | false | not wired; single-instance |
| Email | `RESEND_API_KEY`+`EMAIL_FROM` | unset | fails closed in prod |
| Registration/guest/maintenance | platform config + flags (B10) | open/on/off | backend-enforced, cached 10 s |
| Product flags (B10 registry) | DB flags, rollout buckets, audience | per registry | frontend hiding is never the gate |
