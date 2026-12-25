# B04 API Reference

71 endpoint entries added (OpenAPI 105 → 158 paths, 120 → 191 ops;
contracts in `packages/api-contracts`). Full table: `docs/api/api-reference.md`
(B04 section); machine-readable: `docs/api/openapi.yaml` (Portfolio tag).

Groups: handles/profile (`GET /profiles/handle-availability`,
`PATCH /me/handle`, `GET /profiles/:handle`, `GET/PATCH /me/profile`,
`GET /me/profile/summary`); public (`GET /public/profiles` sitemap feed,
`GET /public/profiles/:handle` + `/projects` + `/evidence`,
`POST …/view|interactions|contact|report`); editor (`GET/PATCH
/me/portfolio`, preview, sections, publish/unpublish, publications,
analytics, contact-messages); showcase CRUD + available + order for
skills/projects/contributions/evidence; media (`POST /me/media/:kind`,
`DELETE /me/media/:id`, `GET /media/:id`); professional records CRUD +
order (education/experience/certifications/social-links) and
`GET /me/resume-data`.

Conventions: owner-only writes, cross-user ids 404, optimistic `version`
conflicts 409 `VERSION_CONFLICT`, reorder requires exact owned id set,
verification always derived (no client badge field).
