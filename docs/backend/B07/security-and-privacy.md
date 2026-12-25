# B07 Security and Privacy

- Auth: Better Auth cookie on HTTP and socket handshake; origin allowlist;
  banned/anonymous rejected; session expiry disconnects sockets.
- Authz: participation + context scope re-checked per operation/event;
  strict Zod rejects forged sender/org/role/room/timestamp/read fields;
  rooms joined only after authorization; revocation evicts sockets.
- Privacy: consent-first DMs, message requests, presence/read/typing
  preferences, private blocks, confidential reports, content-free
  notifications, discoverable-only user search (no email enumeration),
  private search only (never the B01 public index), deleted bodies leave
  search, drafts/outbox/cache cleared on logout.
- Content: bodies rendered as React nodes (no HTML injection), links
  `rel=noopener noreferrer nofollow`, attachments magic-byte validated +
  authorized download + nosniff/CSP sandbox, no server URL fetch (no SSRF).
- Transport/storage: TLS in production; access-controlled storage at rest.
  Messages are NOT end-to-end encrypted — the server can read bodies for
  moderation of reported content. This is stated in the UI settings drawer
  and must never be marketed as E2E.
- Logging/audit: audit metadata allowlist only; message bodies, tokens and
  private URLs are never logged. Rate limits on send/attachment/safety/
  search routes and per-socket buckets.
