# Asset Management

ContentAsset: image/document/example with mime allowlist, alt text required
for images, external safe-URL or inline base64 ≤700KB (1MB body limit),
visibility private|published, owner-scoped archive. SVG is sanitized on
write (scripts/handlers/foreignObject/external refs stripped) and served
with CSP sandbox + nosniff; private assets 404 for unauthorized readers.
Orphan cleanup is manual archive in B09. Production requires object
storage, CDN and malware scanning — documented gate, not claimed.
