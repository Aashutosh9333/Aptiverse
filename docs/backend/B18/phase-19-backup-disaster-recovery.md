# B18 Phase 19 — Backup & Disaster Recovery

## Verdict
**Scripts IMPLEMENTED and drill-verified locally; production backup
schedule/off-host storage/PITR GATED** (nothing deployed).

## What exists
- `scripts/backup-db.sh` / `backup-db.ps1`: `pg_dump` custom format,
  `--no-owner --no-privileges` (restorable across roles/hosts), SHA-256
  sidecar, optional GPG encryption (`BACKUP_GPG_RECIPIENT`), local
  retention prune (default 14 d). Unencrypted run prints a loud warning.
- `scripts/restore-db.sh`: checksum verification, GPG decrypt, and a
  guard refusing targets whose DB name lacks restore/drill/staging/test
  unless `RESTORE_CONFIRM=OVERWRITE` is typed deliberately.

## Drill performed in B18 part 2 (real PostgreSQL 16, temp cluster)
Migration applied → backup taken → restored into
`aptiverse_restore_drill` → row count verified (1/1) → checksum OK →
guard correctly refused a production-named target. This proves the
scripts on a near-empty DB, **not** restore time at production volume.

## Production policy to implement at deploy time
- Managed PG (Neon/Render) automated backups + PITR where the plan
  allows; plus a daily logical dump to object storage (separate
  account/bucket, encrypted, lifecycle 30 d) via the worker host/cron.
- Targets (proposed): RPO 24 h logical / minutes with PITR; RTO 4 h
  pilot. Restore drill monthly into a scratch DB + row-count/health
  checks; record duration. A backup never restored is not a backup.
- Also back up: object-storage bucket (versioning), env/secret
  inventory (names only in repo; values in the host secret manager),
  DNS records export. Code is in git; the DB + files are the business.
- Incident runbook pointers: phase-24.
