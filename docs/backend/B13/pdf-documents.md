# B13 Research — PDF Documents

Uploaded PDFs are **owner-private**: bytes live in the existing B04
local-media storage adapter behind an opaque storage reference,
never in Postgres, and are served only via the download endpoint
with safe headers.

## Endpoints
- `POST /papers/:id/documents` — raw PDF body, `x-file-name` header,
  `%PDF-` signature check, size cap (`RESEARCH_DOCUMENT_MAX_BYTES`),
  SHA-256 checksum, versioned per (owner, paper).
- `GET /papers/:id/documents` — caller's own documents for the paper.
- `GET /documents/:id`, `GET /documents/:id/download` (owner only),
  `DELETE /documents/:id`.

## Rules & limitations
- Another user's document is indistinguishable from nonexistent
  (404); documents never appear in collections/institution views.
- Uploading a PDF does not change the canonical paper's OA status
  and does not make the file shareable.
- Page count is a marker-count **estimate**, not a parse.
- Storage is local: production needs persistent/object storage
  behind the same adapter interface (plus malware scanning) before
  real user uploads — see completion-report.md deployment
  requirements.
