# B11 API Reference

76 operations across 65 paths (OpenAPI total 539 unique paths; see
testing-report.md for the 479-baseline recount). Full contract:
`docs/api/openapi.yaml` (tag "Help & Support") and
`packages/api-contracts`.

Public: `GET /help/overview|categories|categories/:slug|articles|
articles/:slug|faqs|search`, `POST /help/articles/:slug/feedback`,
`GET /policies`, `GET /policies/:slug[/versions/:n]`,
`POST /policies/:slug/accept` (auth), `GET /policies/acceptances/mine`
(auth), `GET|PUT /privacy/cookies`, `GET /status[/incidents[/:publicId]]`.
Tickets: `POST /support/tickets` (guest or auth), `GET /support/tickets/mine`,
`GET|POST /support/tickets/:id[/messages|/reopen|/close|/satisfaction|
/attachments[/:attachmentId]]` (owner or `x-guest-token`).
Admin: `/admin/help/categories|articles|faqs|feedback|analytics`,
`/admin/support/tickets|agents|analytics` (+ drawer actions),
`/admin/policies`, `/admin/status/incidents`. Legacy B10
`PATCH /admin/support/tickets/:id` retained as compatibility mapping.
Errors: stable codes; drafts/private indistinguishable 404; 403 for
missing permission/MFA; 409 version/dedupe/state conflicts; 429 limits.
