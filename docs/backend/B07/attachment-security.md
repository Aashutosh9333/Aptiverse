# B07 Attachment Security

Allowed by content (magic bytes, never client type/extension): PNG/JPEG/
WebP images (B04 validator: metadata strip, dimension bounds, 2 MB image
cap wins), PDF, DOCX (ZIP + `[Content_Types].xml` + `word/document.xml`
required), plain text (UTF-8, no control bytes). ≤10 MB
(`MESSAGING_ATTACHMENT_MAX_BYTES`), ≤5 per message, draft-upload then bind
on send, rate-limited. Executables, archives, SVG/HTML-as-file and unknown
binaries are rejected (422).

Storage keys are opaque; SHA-256 recorded; bytes live behind the B04
storage adapter seam, never in PostgreSQL. Download is participant-
authorized with `nosniff`, CSP `default-src 'none'; sandbox`, private
no-store, safe filename; guessed IDs return 404. Deleted messages blank
the body (leaving full-text search) and delete attachment bytes after
commit. No link previews and no server-side fetch of user URLs — SSRF
surface is zero. Malware scanning is NOT performed; production must front
the storage seam with scanning/object storage (same gate as B04–B06).
