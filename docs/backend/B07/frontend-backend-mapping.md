# B07 Frontend–Backend Mapping — Messaging / Inbox (P26)

Audit date: 24 Dec 2026. Prerequisites B00–B06 COMPLETE WITH MINOR ISSUES
(models 103, unit 95, integration 109, e2e 40, OpenAPI 265 paths/323 ops).
B06 B07 contract (completion report): participants derive from org
membership + hiring-team assignment + candidate ownership; conversation
references organizationId + applicationId (or jobId); re-check scope on
every read/write with `requireOrgContext`/`requireApplicationAccess`;
candidate consent — messaging opens only for submitted applications,
drafts/withdrawn/terminal need an explicit B07 policy (decided below);
notes/evaluations/feedback/audit are never message content; notifications
reuse deduped helpers, content-free text + deep links; audit records
metadata only, never bodies by default; no B06 table pre-created message
storage. All honoured.

## What P26 was before B07

`apps/web/src/features/communication/inbox/` (~130 files, ~3,060 lines):
three-pane layout (list / chat / details, mobile list↔chat), filters
(all/unread/pinned/archived/requests), categories, search panel, composer
(formatting, emoji, attachment picker with simulated upload progress,
reply/edit), message kinds (text/code/image/document/reference/system +
reference cards), reactions, delivery ticks, typing indicator, details
panel/drawers/dialogs (new message, create group, add/remove participant,
block, report, delete, share record, settings), connection banner with
simulated offline queue.

Data was 100% sample: `data/inbox.mock.ts` (fictional people incl.
"CURRENT_USER Alex Morgan", 10 conversations, seed messages, requests,
`SIMULATED_REPLIES`), Zustand store seeded from it, `realtime/
messagingSocket.ts` a simulated 450 ms transport that fabricated
`delivered` and auto-replies, service files (`services/*.api.ts`) pointing
at unimplemented `/api/v1/inbox/*` behind `NEXT_PUBLIC_INBOX_API=1` (never
on). Settings messaging preferences (P27 surface) are local-store sample;
the preferences API lands in B07, full settings wiring stays B08.
Notifications API existed (phase2: list + read-all, dedupeKey) but the
shell bell/panel still read the mock store; no inbox unread anywhere.
Backend stubs: `notifications`/`threads`/`files`/`reports` 501 modules
(threads = B12 community, untouched).

## Mapping (UI → B07 backend)

| P26 surface | B07 source |
|---|---|
| Conversation list, filters, pinned/archived, unread badges, previews | `GET /messaging/conversations` (cursor, filter/type/q), `GET /messaging/unread-count` |
| Requests filter | `GET /messaging/invitations` (group/project invites + direct-message requests) accept/decline |
| Chat history, load older, jump to latest, unread separator | `GET /messaging/conversations/:id/messages` sequence cursor (+`around`) |
| Composer send/reply/edit/delete/react | REST message APIs + Socket.IO `message:send/edit/delete`, `reaction:toggle` (same service) |
| Delivery ticks queued/sending/sent/delivered/read/failed | client outbox states + server sequence + participant delivered/read cursors |
| Typing indicator | socket `typing:start/stop` → `typing:updated` (ephemeral) |
| Presence (new: header/details dot + last seen) | socket presence registry, privacy-filtered; `GET /messaging/presence` bootstrap |
| Attachments picker/preview/download | `POST /messaging/conversations/:id/attachments` (raw binary), authorized download |
| New message dialog | `GET /messaging/users/search` + `POST /messaging/conversations` (DIRECT, consent rules) |
| Create group / add / remove participant | GROUP conversation + invitations + participant role/remove APIs |
| Archive/mute/pin/leave, details preferences | per-participant preference APIs |
| Block dialog / report dialog | `/messaging/blocks`, `/messaging/reports` |
| Search panel (conversation + global) | `GET /messaging/search` (participant-scoped only) |
| Settings drawer | `GET/PATCH /messaging/preferences` (direct/recruiter/group/presence/read-receipt/typing) |
| Connection banner / reconnect | real Socket.IO connection state + outbox retry + missed-message sync |
| Share record drawer | real "my projects" list → LINK message (validated internal href); paste-link |
| Context banner (application/review/project) | conversation context DTO (explicit FKs, live title/status, deep link) |
| Shell unread | header inbox link + real unread-count query (mock notification panel unchanged, B08) |

Removed: `data/inbox.mock.ts`, simulated socket/replies, fake shareable
records, `NEXT_PUBLIC_INBOX_API` gate. No silent sample fallback: signed-out
shows sign-in state, API failure shows error + retry, empty inbox is empty.

## Cross-page entry points (item 29, no redesign)

P02 home/shell unread badge; P10/P11/P17 review surfaces link to
`/inbox?conversation=…` via `POST /reviews/:id/conversation` where a review
id is already in hand (revision review page); P16 project workspace
"Message team" via `POST /projects/:id/conversation`; P19 public profile
keeps B04 contact form (anonymous-safe) and adds signed-in "Message"
(DIRECT create, consent rules apply — public profile ≠ unrestricted DM);
P22 candidate applications "Message hiring team" via
`POST /applications/:id/conversation`; P25 candidate review "Message
candidate" (same endpoint, org side). Eligibility is always re-derived
server-side; buttons are conveniences, never authorization.

## Decisions locked for B07

1. Conversation types DIRECT/GROUP/PROJECT/REVIEW/RECRUITMENT now;
   SUPPORT is a reserved type with no creation path until a support domain
   exists (no fabricated support agent). B12 forums/threads, B14 cohorts,
   B17 AI are future contexts, not built.
2. Recruitment terminal policy (B06 contract): conversation opens for
   submitted, non-terminal applications; WITHDRAWN/REJECTED/HIRED freeze
   sending (history stays readable by participants), drafts never open.
3. Direct-message consent: recipient preference `directMessages`
   (everyone/connections/nobody, default connections) + B04
   `allowContact` + blocks. "Connections" = shared conversation, shared
   org, review/application/project relationship. Non-eligible first
   contact becomes a message *request* (invitation with preview) when
   `messageRequests` allows, else 403. Existing conversation always
   continues unless blocked.
4. PostgreSQL is authoritative; Socket.IO is transport only. Persist →
   ack → broadcast. No exactly-once claim: idempotent `clientMessageId`
   + sequence cursors + reconciliation sync give at-least-once with
   dedupe. In-memory presence/typing/rooms = single instance; Redis
   adapter is a documented future step, not claimed.
5. No E2E encryption claim: TLS in transit + access-controlled storage;
   server can read bodies (moderation/reports require it). Stated plainly
   in UI/docs.
