# P19 — Public portfolio

Route: `/p/[handle]` · Access: public opt-in

SSR from `GET /api/v1/public/profiles/:handle` (published snapshot DTO
with live revocation/privacy filtering), Next metadata/canonical/OG/
JSON-LD, noindex for unlisted/private/unpublished. Distinct
private/unpublished/not-found states come from API codes. No sample data.
