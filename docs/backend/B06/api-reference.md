# B06 API Reference (summary)

Canonical: `docs/api/openapi.yaml` (265 paths / 323 operations; B06 added
74 operations) and `docs/api/api-reference.md` B06 table;
`packages/api-contracts` carries route builders + ENDPOINTS entries.

Groups: organizations/members/invitations/permissions/transfer/suspension;
jobs duplicate/preview/revisions + screening patch/reorder; dashboard/
analytics (org + job); pipeline/candidates/bulk/export; candidate
detail/move/decision/assign; notes/tags; criteria/evaluations; hiring
team; activity/audit; interviews/participants/feedback; offers +
confirm-hiring; candidate `/me/offers` + `/me/information-requests`.

Conventions: session auth; Zod validation (422); typed errors
(401/403/404/409/422/429); cross-org/draft = 404; stale version = 409;
sensitive mutations rate-limited; explicit `confirm: true` for reject,
bulk reject, offer send/withdraw, candidate accept/decline,
confirm-hiring. Pagination: page/limit with meta; pipeline candidates
bounded per stage with totals.
