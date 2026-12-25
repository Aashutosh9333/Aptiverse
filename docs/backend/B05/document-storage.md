# Document Storage

Resume/cover-letter/supporting uploads: raw bytes, 5 MB cap,
magic-byte sniffing vs extension (PDF/DOC/DOCX/TXT/PNG/JPG only; no
executables), filename sanitized (no traversal), opaque storage keys,
SHA-256 checksum, bytes in the B04 storage adapter (`MEDIA_STORAGE_DIR`
local FS in dev — NOT production object storage; production requires
persistent dir or S3-compatible adapter, no paid service required by
code). No execution/rendering of uploads server-side. Malware scanning
is NOT implemented — production gate: add AV scanning + content
disposition (already attachment + nosniff) before public launch.
Access: owner always; authorized org members only for documents
attached to submitted applications; downloads via HMAC-signed
5-minute tokens, no permanent public URLs.
