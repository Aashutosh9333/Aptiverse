# B11 Performance

- FTS GIN indexes (articles/FAQs/policy versions), trigram title index,
  active-ticket partial index, category/status/escalation indexes.
- Bounded pagination everywhere (limit ≤ 50 public/admin lists);
  counts via aggregate queries; no N+1 in queue/overview DTOs.
- Public guest responses cacheable (60s + stale-while-revalidate);
  private/draft responses never publicly cached.
- Analytics bounded windows with aggregate SQL; notification fan-out
  bounded (1,000 in-app / 100 email) with truncation flags.
- No microservices; single API + PostgreSQL.
