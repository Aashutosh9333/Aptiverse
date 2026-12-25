# B06 Organization Management

- Create: creator becomes owner. Profile edit requires `org.manage` +
  writable org; audited. Public company page serves eligible jobs only;
  suspended organizations are hidden.
- Switch: `GET /me/organizations` returns memberships with role, org status
  and permission grants; P23 switcher stores selection in the URL.
- Members: list is role-scoped (interviewer/viewer see only themselves in
  org detail). Add/patch/remove enforce the matrix, no-escalation and
  last-owner rules; suspension reversible; removal deactivates hiring-team
  rows and revokes access immediately.
- Invitations: email + role (never owner), SHA-256 token hash stored, raw
  token returned once to the inviter as a secure link — email delivery is
  not configured and never claimed sent. Recipient email must match the
  signed-in account; expiry enforced; single-use; resend revokes the old
  pending token; one pending invitation per (org, normalized email).
- Ownership transfer: owner-only, target active member, previous owner
  becomes admin unless `keepOwnerRole=true`.
- Verification: org requests, platform admin decides (B05). Platform-admin
  suspension makes the org member-read-only and hides public jobs;
  reinstatement restores both.
