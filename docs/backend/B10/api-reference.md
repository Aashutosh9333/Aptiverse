# B10 API Reference

85 B10 routes across 76 paths (plus pre-existing org verification/
suspension). OpenAPI: 479 paths / 575 operations total
(`docs/api/openapi.yaml`, YAML-validated); contracts in
`packages/api-contracts`. Groups: `/admin/reauth`, `/admin/me`,
`/admin/overview`, `/admin/analytics`, users + enforcement + sessions,
organizations, permissions/roles/role-assignments, content removal,
evidence revoke, engineering, hiring, security-events, verifications,
moderation policies/queue/cases/notes/evidence/decisions, appeals,
approvals, exports, jobs, health, audit (+verify), config, flags,
announcements, incidents, support queue, bootstrap; user-facing
`/reports`, `/reports/mine`, `/moderation-appeals/*`, `/support/tickets*`,
`/platform/config`, `/platform/flags/evaluate`. See
`docs/api/api-reference.md` B10 section for per-route access notes.
