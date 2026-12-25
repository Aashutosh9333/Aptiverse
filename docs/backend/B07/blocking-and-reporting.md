# B07 Blocking and Reporting

Block/unblock/list + preferences (direct/recruiter/group/presence
audiences, message requests, read receipts, typing, notifications).
Blocking prevents DMs, invitations, presence and typing in both REST and
socket paths, revokes pending invitations both ways, is private (the
blocked user sees a non-revealing denial, never notified), and does not
erase shared history or formal records. In shared groups the blocker's
view collapses the blocked sender's messages; block is not a group ban.
No self-block; dedupe via unique pair.

Reporting: spam/harassment/fraud/impersonation/threat/inappropriate/other,
participant/message validated, open-report deduped, rate-limited,
confidential (reporter never exposed, sender not notified). Moderation
queue is platform-admin only; viewing a reported body is explicit-purpose
and audited; resolution may remove the message. No automatic punishment.
This is the B10 moderation seam — the console itself is future work.
