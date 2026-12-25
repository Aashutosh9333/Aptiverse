# B07 Offline and Reconnect

Client: connection banner (offline/reconnecting + queued count), outbox
in Zustand with pending/failed states and manual retry, drafts per
conversation, socket.io reconnection with exponential backoff + jitter
(1s → 15s cap). On reconnect the provider rejoins the active room,
sequence-syncs missed messages (`conversation:sync` after last known
sequence), invalidates lists/unread/invitations, re-subscribes presence
and flushes the outbox in order. Server state is revalidated on every
operation, so stale rooms/permissions cannot be replayed. Logout and
session expiry disconnect the socket and clear drafts, outbox, presence,
typing and all messaging query caches — private state never leaks across
accounts on a shared device.
