# Attachment Security

Allowlist by content sniffing (magic bytes), not filename: PNG/JPEG/
WebP/GIF/PDF/plain-text logs/JSON/CSV. Executables (MZ/ELF), scripts
(shebang/PHP/script tags), NUL/control bytes and >5 MB files refused.
Safe filenames generated; content type wins over claimed name/extension.
Stored via the B10 media adapter under opaque keys; download requires
requester/guest-token or scoped-agent authorization, served
`Content-Disposition: attachment` + `nosniff` + no-store. Max 20 active
attachments per ticket. UI warns against sensitive data (passwords,
codes). Limitation: no malware scanning in this phase — production
requires a scanner + object storage (see deployment-requirements.md).
