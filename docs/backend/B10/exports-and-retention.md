# Exports & Retention

Kinds: analytics, case, audit, organization, user. Dual-approved,
MFA + recent auth to request and download, max 5,000 rows, private
files under the export directory (`admin/<userId>/<id>.csv`), path
confinement, CSV formula-injection escaping, TTL from
`DATA_EXPORT_TTL_HOURS` (default 72h), export-expiry job. Reporter
identity and internal notes are never exported. Limitations: local-disk
storage in dev (object storage required in production); download
currently accepts `currentPassword` as a query parameter — redesign to
POST/header before production exposure. Retention fields exist on
evidence/cases/audit; no jurisdiction-specific retention claim is made
without legal review.
