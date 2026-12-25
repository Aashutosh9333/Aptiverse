# B07 Conversation Authorization

Every REST call and socket event re-checks authorization server-side.
Identity, roles, org, room and timestamps are never trusted from the
client; strict Zod schemas reject forged fields (e.g. `senderId` → 422).
Non-participants receive indistinguishable 404s (existence is private).
Messaging requires a registered account; anonymous/guest → 403
ACCOUNT_REQUIRED. Banned users cannot be messaged/invited.

## Direct (consent)
Public profile ≠ unrestricted DM. Order: self → blocks → existing
conversation → recipient `directMessages` preference
(everyone/connections/nobody, default connections) + B04 `allowContact`
required for strangers → message request (invitation with preview) if
`messageRequests` allows → non-revealing 403. "Connections" = shared
conversation/org/review/application/project relationship. Blocked-by-them
is indistinguishable from a closed preference. Existing conversations
continue unless blocked.

## Group / project
Groups: invite-only with consent (groupInvitations preference + blocks),
OWNER/ADMIN/MEMBER, owner-transfer demotes previous owner, size ≤ 100,
history from join (`visibleFromSequence`). Project: one conversation per
project; owner or enrollee may open; enrollees are NOT auto-added;
joining an existing conversation needs an invitation (or ownership).

## Review / recruitment
Review: contributor + assigned reviewer only; cancelled/expired freezes
sending; chat never accepts a submission or issues evidence (B03 owns
transitions). Recruitment: one conversation per application; candidate +
scoped org members join-on-open via B06 `requireOrgContext` /
`requireApplicationAccess` re-checked every read/write; viewer role cannot
message; drafts never open (404); WITHDRAWN/REJECTED/HIRED freeze sending
with history readable; internal notes/evaluations are never message
content; messages never change pipeline stages.

## Departed participants
LEFT/REMOVED participants lose realtime rooms immediately and can read
history only up to departure. Revocation (org/team removal, block) blocks
future sends via send-blocked checks on every operation.
