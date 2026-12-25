# B08 Retention Policy (per entity)
- DELETE: sessions, accounts (password/OAuth), two-factor, preferences,
  profile, portfolio, notes, collections, saved items, goals, progress,
  notifications, search history, exports (files+rows), blocks, media rows,
  education/experience/certifications/social links, org memberships.
- ANONYMIZE: user tombstone (`Deleted user`, `deleted-<id>@deleted.invalid`),
  sent message bodies cleared, application PII cleared (status retained).
- RETAIN: moderation reports/audit, org records, application status
  history, recruitment audit (FK coherence via tombstone).
- TRANSFER: sole-owner org → earliest admin/member; ownerless org suspended.
- REVOKE: sessions/sockets at request time; public links/search immediately.
Backups, legal holds and third-party processors: not available in this
deployment — deletion of backups cannot be claimed until a backup system
with a deletion path exists (deployment-requirements.md).
