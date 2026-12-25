# User Management

`GET /admin/users` (search, role/status/date/verification filters,
pagination) and `GET /admin/users/:id` (profile, learning, moderation,
orgs, roles). Field-filtered DTOs: limited view hides email; full view
adds email/verified/handle; `twoFactorEnabled` only with enforcement
permission. Password hashes, tokens, OAuth data, diaries, private notes
and unrestricted messages are never exposed. Session revocation:
`POST /admin/users/:id/sessions/revoke`. Enforcement:
`POST /admin/users/:id/enforcement`, reversal
`POST /admin/enforcement/:id/reverse`. Moderator direct enforcement
without a matching case is blocked. All writes need reason + audit;
temporary suspension needs recent auth; permanent needs dual approval.
