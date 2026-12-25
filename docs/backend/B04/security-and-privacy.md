# B04 Security & Privacy

- Auth: Better Auth session; editor/records/media writes owner-only;
  ownership-scoped queries; frontend ids/roles never trusted.
- Handles: normalization + reserved list + DB unique + rate limit
  (60/min); public profile reads 240/min; contact/report 10/15min;
  sensitive-write limiter on mutations.
- Input: Zod schemas, text sanitized/stripped of markup, safe-external-URL
  validation, social platform host checks, no URL fetch/execute.
- Media: raw upload, magic-byte type detection (PNG/JPEG/WebP/PDF), size
  cap (`MEDIA_MAX_BYTES`, default 2,000,000), dimension bounds (avatar
  ≥64×64, max 4096), metadata stripping (PNG text/EXIF, JPEG APP1/comments,
  WebP EXIF/XMP). Bytes via storage adapter (`MEDIA_STORAGE_DIR`); dev
  adapter writes `./.data/media`; production without `MEDIA_STORAGE_DIR`
  returns `MEDIA_STORAGE_NOT_CONFIGURED` — production object storage plugs
  in behind the same interface, no paid service required by code, no large
  PG binaries.
- Analytics privacy: daily aggregates only, bot UA filter, owner views
  excluded, dedupe via daily-salted HMAC receipts; no raw IP/UA stored;
  `uniqueVisitorsEstimate` labelled an estimate. Repeat views count toward
  total views; uniques dedupe per visitor-day.
- DTO allowlists prevent private-field leakage; search indexes published
  snapshot text only.
