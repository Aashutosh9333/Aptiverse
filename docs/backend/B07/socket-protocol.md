# B07 Socket Protocol (v1)

Path `/api/socket.io`, same-origin by default (Better Auth cookie through
the Next `/api` rewrite). Verified 24 Dec 2026 against production builds:
both polling and websocket upgrade connect through the Next origin after
`skipTrailingSlashRedirect` + an explicit `/api/socket.io` rewrite
preserving the trailing slash Socket.IO intercepts (without them the
308 redirect / slash-stripping rewrite 404s the handshake). Behind any
other production proxy, forward the upgrade or set
`NEXT_PUBLIC_SOCKET_ORIGIN` to the API origin. Handshake: Better Auth
session + origin allowlist + banned/registered checks; expired sessions
get `session:expired` and disconnect. Per-event Zod strict validation,
per-socket rate buckets (send/edit 30/min, typing 60, join 120, sync 60,
general 300), 1 MB max payload, ping 25s/20s, graceful shutdown.

Client → server (all acked `{ok,v,data|error,message,retryAfterSeconds?}`):
`conversation:join/leave`, `message:send/edit/delete`, `reaction:toggle`,
`conversation:read/delivered`, `typing:start/stop`, `presence:subscribe`,
`conversation:sync` (afterSequence, ≤500).

Server → client: `message:created/updated/deleted`, `reaction:updated`,
`receipt:updated`, `typing:updated`, `presence:updated`,
`conversation:updated/removed`, `invitation:created`,
`notification:created`, `unread:updated`. Rooms are per-conversation and
per-user only; join is participant-authorized and marks delivered.
Protocol version `v:1` on every ack/payload for future evolution.
