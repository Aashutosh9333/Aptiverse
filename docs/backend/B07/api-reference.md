# B07 API Reference (summary)

Full contract: `docs/api/openapi.yaml` (Messaging tag, 297 paths / 365
operations total) + `packages/api-contracts` route builders + socket
protocol in socket-protocol.md. Base `/api/v1/messaging` plus context
openers `POST /api/v1/applications/:id/conversation`,
`/reviews/:id/conversation`, `/projects/:id/conversation` — 42 REST
operations. All require a registered Better Auth session; errors use the
B00 shape `{success:false,error,message,details?,requestId}`; validation
failures are 422; non-participants get 404. Cursor pagination for
conversations/messages/search; `clientMessageId` idempotency on send.
