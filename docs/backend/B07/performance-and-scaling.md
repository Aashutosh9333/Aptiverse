# B07 Performance and Scaling

Cursor pagination everywhere (history 50/100, conversations 30/50, search
30/50, sync ≤500); grouped unread SQL (no N+1); bounded hydration
(attachments/reactions/replies/hidden in 4 queries); preview stored on the
conversation row; FTS GIN + trigram indexes; typing throttled with TTL;
presence in-memory with bounded subscription batches (≤50); rooms cleaned
on disconnect/leave/revocation. Known approximation:
`listConversations` fetches a bounded window (limit×4, max 200) then
applies unread/q filters on DTOs, so cursor behaviour under heavy
filtering is approximate — acceptable at current scale, revisit with a
materialized unread counter if lists grow.

Single API instance: presence/typing/rooms/rate-limits are in-memory.
Scale-out path (documented, NOT tested/claimed): Socket.IO Redis adapter,
sticky sessions or Redis-backed presence, shared rate limiting, object
storage + malware scanning for attachments. No Kafka/microservices —
PostgreSQL + one modular monolith remains the architecture.
