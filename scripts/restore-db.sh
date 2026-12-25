#!/usr/bin/env bash
# B18 phase 19 — restore a backup-db.sh dump into a TARGET database.
# Usage:
#   TARGET_DATABASE_URL=postgresql://... ./scripts/restore-db.sh backups/aptiverse-<stamp>.dump[.gpg]
# Safety: refuses to restore over a database whose name does not contain
# "restore", "drill", "staging" or "test" unless RESTORE_CONFIRM=OVERWRITE
# is set — restoring over production is a deliberate, typed decision.
set -euo pipefail

: "${TARGET_DATABASE_URL:?TARGET_DATABASE_URL is required}"
DUMP="${1:?usage: restore-db.sh <dump file>}"
[ -f "$DUMP" ] || { echo "No such file: $DUMP"; exit 1; }

DB_NAME="$(printf '%s' "$TARGET_DATABASE_URL" | sed -E 's#\?.*##; s#.*/([^/]+)$#\1#')"
case "$DB_NAME" in
  *restore*|*drill*|*staging*|*test*) ;;
  *)
    if [ "${RESTORE_CONFIRM:-}" != "OVERWRITE" ]; then
      echo "Refusing: target database '$DB_NAME' does not look like a drill/staging DB."
      echo "Set RESTORE_CONFIRM=OVERWRITE only if you truly mean to overwrite it."
      exit 1
    fi
    ;;
esac

if [ -f "$DUMP.sha256" ]; then
  echo "Verifying checksum..."
  (cd "$(dirname "$DUMP")" && sha256sum --check "$(basename "$DUMP").sha256")
fi

PLAIN="$DUMP"
if [[ "$DUMP" == *.gpg ]]; then
  PLAIN="$(mktemp -t aptiverse-restore-XXXXXX.dump)"
  trap 'rm -f "$PLAIN"' EXIT
  gpg --batch --yes --decrypt --output "$PLAIN" "$DUMP"
fi

echo "Restoring $DUMP into database '$DB_NAME'..."
pg_restore --clean --if-exists --no-owner --no-privileges \
  --dbname="$TARGET_DATABASE_URL" "$PLAIN"

echo "Restore complete. Post-restore checks (phase-19): row counts on"
echo "User/OutboxEvent, prisma migrate status, API /api/v1/health/ready."
