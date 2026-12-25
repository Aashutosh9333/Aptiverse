# B12 Moderation & Privacy

Permissions (added to the B10 catalogue, 65 → 68; seeded via the existing
`seedB10` matrix re-assertion):
- `community.moderate` — pin/unpin/lock/unlock/restrict/remove/restore
  threads, remove/restore posts (MODERATOR, PLATFORM_ADMIN, SUPER_ADMIN).
- `community.announce` — pin as announcement (same roles).
- `community.analytics.read` — aggregate analytics (moderator, platform
  admin, super admin, auditor read-only). Support holds none.

Every moderator action writes a `DiscussionModerationEvent` plus a B10
hash-chained `AdminAuditLog` row in the same transaction, and notifies
the content author. Denied attempts are audited by the B10 guard.

Reports reuse B10: `POST /threads/:id/report` and `/posts/:id/report`
create `ContentReport` rows (`discussion_thread`/`discussion_post`
targets, also accepted by the generic `POST /api/v1/reports`), same-day
dedupe, category priority from the B10 taxonomy. Report volume never
auto-enforces; cases/triage/appeals stay in B10.

Privacy: reporter identity never shown to the reported party (B10 rule);
blocked-pair content hidden from lists and tombstoned in threads;
mentions bounded (10/body), block-checked, deduped per version;
contributions endpoint 404s restricted/anonymous/banned users and hides
recent threads when activity visibility is private; view counts are
aggregate daily buckets (no user/IP). Participation checks B10
restrictions + B04 profile restriction + anonymous-account gate.
