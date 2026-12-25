# B08 Messaging Preferences
B07 owns `MessagingPreference`/`UserBlock`; Settings is a second surface
delegating to the B07 service (same audit + eligibility). Direct/recruiter/
group audiences, message requests, presence, read receipts, typing,
message notifications apply immediately to REST + Socket.IO eligibility;
receipts-off discloses nothing, presence-off does not broadcast, unread
counts stay owner-only. Blocked list/search/block/unblock with confirm;
unblock never restores conversations/invitations. Blocking does not alter
applications/reviews. P26 and P27 share the one system.
