# B18 Phase 18 — Errors, Logs, Observability, Health, SLO, Load

## Verdict
**Structured logs + health probes + metrics hooks IMPLEMENTED;
external observability (error tracking, metrics exporter, alerting,
uptime checks) GATED** — no provider configured, no SLO is measured yet.

## As audited / implemented
- Errors: central handler, stable codes, envelope with `requestId`,
  Prisma/body-parser mapping, no stack/detail leakage in production,
  reserved-key spoofing fixed in part 1.
- Logs: JSON lines, level filter, key-based redaction at any depth +
  free-text scrubbing of credential URLs/Bearer tokens (part 1),
  request log with method/path/status/duration (no query strings).
  `APP_ENV`/`APP_RELEASE` now exist for log/health correlation; set
  `APP_RELEASE` to the git SHA at deploy time.
- Health: `GET /api/v1/health` (existing), **new**
  `/api/v1/health/live` (process only — DB outage must not restart-loop)
  and `/api/v1/health/ready` (bounded 2 s DB probe, 503 when down or
  unconfigured; verified locally: live 200, ready 503 `not_configured`
  without DB). No env/version/host disclosure. Admin Operations health
  now labels cache/storage/worker/email modes honestly + metrics snapshot.
- Metrics hooks: `infra/metrics.ts` in-process counters (status class,
  latency buckets, 5xx rate; **no path/user labels** — cardinality
  discipline), recorded per request, snapshot in admin health. Resets on
  restart, per-instance. This is a seam, not a metrics system.

## SLO targets (proposed, NOT measured)
Pilot: availability 99% monthly on `/health/ready` from an external
checker; p95 API latency < 500 ms on core reads; error budget policy =
freeze features when burned. These become real only with an uptime
checker + exporter (e.g. Grafana Cloud / Sentry free tiers — operator
choice, accounts not created) and 30 days of data. Do not quote SLOs
externally before then.

## Load / stress
- `tests/load/health-and-reads.js`: k6 smoke + ramp (5→50 VUs) with
  thresholds. **Not run** — no k6 binary, no staging target. Run only
  against staging, never production; extend with authenticated read/
  write journeys + seed data volume before trusting numbers.
- `scripts/load-smoke.mjs`: bounded local smoke (hard caps). Ran in
  B18 part 2 against the API without DB: 200 requests, concurrency 10,
  0 failures, p50 7.2 ms / p95 62.1 ms on `/health/live`. Sanity only —
  **not a capacity claim** (no DB, no auth, laptop-class sandbox).
