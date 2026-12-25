# B18 phase 19 — Windows PowerShell backup (mirror of backup-db.sh).
# Usage:
#   $env:DATABASE_URL = "postgresql://..."
#   .\scripts\backup-db.ps1
# Requires pg_dump on PATH (PostgreSQL client tools). Optional:
#   $env:BACKUP_DIR, $env:BACKUP_RETENTION_DAYS
# Encryption: use the .sh version with GPG, or encrypt the .dump with
# your tool of choice before moving it off-host. Never commit backups.
$ErrorActionPreference = "Stop"
if (-not $env:DATABASE_URL) { throw "DATABASE_URL is required" }
$BackupDir = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { ".\backups" }
$Retention = if ($env:BACKUP_RETENTION_DAYS) { [int]$env:BACKUP_RETENTION_DAYS } else { 14 }
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$Out = Join-Path $BackupDir "aptiverse-$Stamp.dump"
Write-Host "Backing up to $Out"
pg_dump --format=custom --no-owner --no-privileges --file=$Out $env:DATABASE_URL
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }
$Hash = (Get-FileHash $Out -Algorithm SHA256).Hash.ToLower()
"$Hash  $(Split-Path $Out -Leaf)" | Set-Content "$Out.sha256"
Write-Host "Checksum: $Out.sha256"
Write-Host "WARNING: backup is NOT encrypted. Treat the file as production data."
Get-ChildItem $BackupDir -Filter "aptiverse-*.dump*" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$Retention) } |
  Remove-Item -Force
Write-Host "Done. Test restores regularly (docs/backend/B18/phase-19-backup-disaster-recovery.md)."
