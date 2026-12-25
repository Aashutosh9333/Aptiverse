# Model Reuse Audit

Reused: User, profiles/handles (B04), Notification (B07), UserBlock/privacy (B08), achievements (B01), ContentReport/ModerationCase/AuditEvent (B10), storage adapter (B04/B05). CommunityTag separate from Technology: community tags are user-facing discussion topics with follow counts, Technology is curriculum/project taxonomy; merging would couple moderation/follow semantics to curriculum. Discussion-specific models justified: no existing thread/post/vote/poll/reputation-ledger entities; messaging conversations are private DM semantics, not public forum.
