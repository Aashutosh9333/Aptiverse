# B11 Security Model

- Auth/ownership/agent scope enforced in queries; moderator
  assigned-only; support claim-only assignment; Authorized publish
  permissions explicit; policy publish + MFA/recent-auth.
- Drafts/notes/private tickets never in public DTOs or search.
- Safe structured content (B09 schema rejects executable markup);
  rendered as text. Strict Zod schemas (mass assignment rejected).
- Attachments: sniffing allowlist, size cap, safe names, private
  authorized download, nosniff, no execution. No malware scanner yet.
- Guest tokens hashed + expiring; wrong token = 404; rate limits on
  create/feedback/guest access; CSRF via existing session/origin model.
- Transactions + optimistic versions + unique constraints for
  concurrent claim/publish/acceptance; idempotent acceptance/dedupe.
- Audit: hash-chained B10 audit for admin mutations; immutable ticket
  events; redaction of secrets/personal data in DTOs and logs.
- FTS parameterized and bounded; ticket queries paginated/indexed;
  public cache headers with draft exclusion (no stale private data).
