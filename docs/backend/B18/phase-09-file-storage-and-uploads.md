# B18 Phase 09 — File Storage & Uploads (gated)

## Verdict
**S3-compatible adapter IMPLEMENTED (SigV4, no SDK); object storage and
malware scanning GATED** — no bucket, no scanner provisioned. Local disk
is dev-only and the new adapter refuses it in production.

## What exists
- `apps/api/src/infra/storage.ts`: `ObjectStorage` interface;
  `localObjectStorage` (dev, 0600 files, path-confined, **throws in
  production**, no signed URLs — authorized API routes stream bytes);
  `S3ObjectStorage` (AWS S3 / Cloudflare R2 / MinIO, path-style,
  private-by-default — no ACL header is ever sent, presigned GET URLs
  capped at 1 h, 30 s timeouts). Env `STORAGE_DRIVER=local|s3` +
  `S3_ENDPOINT/BUCKET/REGION/ACCESS_KEY_ID/SECRET_ACCESS_KEY`
  (all-or-none, fail-fast). Presign shape unit-tested; **no live bucket
  was tested** — first real put/get/presign against R2/S3 is a launch
  checklist item.
- Quarantine contract: `newObjectKey(tenant, ext)` → `quarantine/<tenant>/
  <uuid>.<ext>`; `promotedKey()` after a clean scan; `assertDownloadable
  (scanStatus)`: `infected` never downloadable; **production: `unscanned`
  is not downloadable**; dev allows unscanned (labelled, not a safety
  claim). `MALWARE_SCAN_PROVIDER=none|external` (none today; boot warns
  in production).

## Upload validation as audited (pre-existing, kept)
Magic-byte type detection (never client Content-Type/filename), size
caps, image dimension bounds + EXIF/metadata stripping
(`modules/portfolio/media.ts`), attachment allowlist PNG/JPEG/WebP/PDF/
DOCX/text with executables/archives/HTML/SVG rejected
(`modules/messaging/attachments.ts`), opaque server keys, SHA-256
recorded, participant/owner-authorized download routes, upload rate
limits. No server-side fetch of user URLs (no SSRF surface).

## Gaps / cutover required before real users
1. Existing media/attachment/export paths still write via the legacy
   local-dir seam (`MEDIA_STORAGE_DIR`); they must migrate to
   `getObjectStorage()` + quarantine keys + a `scanStatus` column
   (additive migration) before production uploads are enabled. Until
   then production must keep uploads disabled or accept the documented
   single-host disk risk — the launch checklist blocks on this.
2. Malware scanner: provision (e.g. ClamAV sidecar or a scanning API),
   worker topic `file.scan` → promote or quarantine-infect. Not built.
3. Bucket policy: private, versioning on, lifecycle for quarantine/
   exports, least-privilege keys scoped to the one bucket.
