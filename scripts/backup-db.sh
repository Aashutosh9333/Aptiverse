#!/usr/bin/env bash
# B18 phase 19 — PostgreSQL backup: pg_dump custom format + SHA-256
# checksum + optional GPG encryption. Usage:
#   DATABASE_URL=postgresql://... BACKUP_DIR=./backups ./scripts/backup-db.sh
# Optional: BACKUP_GPG_RECIPIENT=<key id>  encrypts to .dump.gpg
#           BACKUP_RETENTION_DAYS=14       prunes older local backups
# The dump contains ALL user data: store encrypted, off-host, access-
# controlled. Never commit backups. Restore: scripts/restore-db.sh.
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/aptiverse-$STAMP.dump"

echo "Backing up to $OUT"
# --no-owner/--no-privileges: restorable into a differently-named role
# (Neon/Render/local drill). Custom format = parallel restore + selective.
pg_dump --format=custom --no-owner --no-privileges \
  --file="$OUT" "$DATABASE_URL"

if [ -n "${BACKUP_GPG_RECIPIENT:-}" ]; then
  gpg --batch --yes --encrypt --recipient "$BACKUP_GPG_RECIPIENT" \
    --output "$OUT.gpg" "$OUT"
  rm -f "$OUT"
  OUT="$OUT.gpg"
  echo "Encrypted: $OUT"
else
  echo "WARNING: backup is NOT encrypted (set BACKUP_GPG_RECIPIENT). Treat the file as production data."
fi

sha256sum "$OUT" > "$OUT.sha256"
echo "Checksum: $OUT.sha256"

# Local retention prune (off-host copies need their own lifecycle policy).
find "$BACKUP_DIR" -name 'aptiverse-*.dump*' -mtime "+$RETENTION_DAYS" -delete
echo "Done. Verify restores regularly — an untested backup is not a backup (phase-19 drill)."
