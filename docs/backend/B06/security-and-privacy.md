# B06 Security & Privacy

- AuthZ: centralized policies; permission + job/application scope checked
  server-side on every action; frontend IDs/roles never trusted; suspended/
  removed members lose access immediately; org suspension = read-only.
- Invitations: hash-only token storage, recipient-bound, expiring,
  single-use, resend revokes prior token; raw link shown once to inviter.
- Documents: signed short-lived links, audit on org access, CSP sandbox +
  nosniff + no-store on download/preview, traversal-safe filenames, stored
  content-type. Production limits: storage is the B04 local-FS adapter seam
  — production needs persistent/object storage and malware scanning; no
  claim otherwise.
- Input: Zod everywhere; meeting/website URLs validated http(s);
  protected-term screening for questions/tags/criteria; text cleaned and
  length-bounded; DTO allowlists (viewer/interviewer/candidate reductions).
- Concurrency: transactions for multi-row writes, optimistic version
  checks (409), unique/partial-unique race backstops (P2002→409), deduped
  notifications and history rows.
- Performance: groupBy counts, bounded pipeline columns, paginated
  candidates, trigram search indexes, scoped analytics aggregation; no
  unbounded candidate loads.
- Rate limiting: sensitive mutations use the B00 sensitive limiter
  (in-memory/single-instance default — production needs a shared store).
- Retention/deletion: no automatic candidate-data purge in B06 and no
  legal compliance claim; operator policy required before production
  hiring use. Audit log is append-only by DB trigger.
