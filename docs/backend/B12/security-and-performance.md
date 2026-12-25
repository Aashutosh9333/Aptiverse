# Security and Performance

Auth, ownership, validation, XSS-safe rendering (no scripts/iframes), vote/poll/reputation/accepted integrity via uniques+transactions, rate limits, spam controls, attachment allowlist+content verification (local-FS dev adapter; prod uploads gated on object storage+malware scan), draft isolation, blocked handling, concurrent protection. Feed/search indexes, cursor pagination, bounded replies/content, no N+1 DTO assembly, no Redis for unmeasured problems.
