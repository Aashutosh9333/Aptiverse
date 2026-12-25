# B13 Research — Security & Performance

## Security
- Zod-validated DTOs (strict objects) on every write; safe-text
  limits on titles/descriptions; rate limiters on research writes
  and provider calls.
- Import URL allowlist, parsed never fetched (no SSRF surface);
  bulk import capped at 100 records / 1 MB.
- PDF upload: raw body, `%PDF-` signature, size cap, SHA-256,
  opaque storage key, owner-only download with safe headers;
  frontend reader disables PDF scripting (pdfjs-dist 4.10.38).
- CSV export formula-safe; provider responses Zod-validated;
  provider secrets never returned (`GET /providers` flags only).
- Existence-hiding 404s for private resources; admin actions
  reason-required and audited (B10).

## Performance
- FTS (generated weighted tsvector + GIN) and title trigram index
  for catalogue search; identifier unique index doubles as the
  dedupe lookup.
- Provider pacing + 10-minute in-memory TTL cache (≤500 entries)
  protects provider quotas; canonical papers are the durable cache.
- **Single-instance limitation**: cache/pacing/rate limits are
  in-memory; multi-instance deployment needs shared limiter/cache
  (arXiv's 3 s rule is per operator across all hosts).
- Catalogue relevance re-sorts the current page after DB pagination
  (documented limitation).
