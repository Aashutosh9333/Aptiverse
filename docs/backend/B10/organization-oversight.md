# Organization Oversight

`GET /admin/organizations[/:id]`: status, memberships, jobs, reports,
restrictions, verification state. Verification/suspension endpoints keep
their B05/B06 contract and gained RBAC + audit (no MFA, to preserve the
existing flow). Private application contents are never exposed.
Suspended organizations are read-only through the existing
`requireOrgWritable` guard; applications are preserved. No fabricated
verification evidence; decisions are reasoned and auditable.
