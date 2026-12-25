# B07 Presence and Read Receipts

Presence is in-memory (multi-socket aware), published only to authorized
subscribers with preference (everyone/connections/nobody, default
connections) and blocks re-checked at publish time. No heartbeat writes
to PostgreSQL. Last-seen is the disconnect time of the last socket.
Presence is never fabricated: unknown/unauthorized users simply have no
presence view. Redis presence is a future scale-out option only.

Typing is in-memory with 6s TTL, throttled client-side, preference-gated
(`typingIndicators`), cleaned up on disconnect/leave/send, never
persisted and never includes draft content.

Receipts are monotonic per-participant cursors. Joining a room marks
delivered; viewing marks read. Read position is shared only when the
reader's `readReceipts` preference is on; delivered still shows. Muted/
archived conversations are excluded from the unread total; notifications
skip muted and preference-off users, are content-free, deep-linked, and
grouped by read-cursor epoch dedupe key so busy groups cannot flood.
