# Membership and Invitations

## Membership
Tenant truth is active `OrganizationMember`. Institution roles layer on top via `InstitutionRoleAssignment` and `CohortMembership`. `GET /institutions/:orgId/members` supports role/departmentId/search/status filters and pagination; emails are returned only to actors with `institution.members.manage`. `PATCH/DELETE /institutions/:orgId/members/:memberId` handle role change, suspend, remove, and restore, all rank-checked, with final-owner protection. Institution role sync maps to `OrganizationMember.role` (`owner`/`admin`/`member`) without clobbering recruitment roles in dual-capability organizations.

## Invitations
Reuses B06 `OrganizationInvitation`, extended with institution roles and optional cohort/department/program placement:
- `POST/GET /institutions/:orgId/invitations` — create/list (requires `institution.invitations.manage`).
- `POST /institution-invitations/:token/accept` — recipient-bound accept.
- `POST /institution-invitations/:invitationId/revoke` — revoke pending invite.
- Tokens are **hashed at rest, expiring, single-use, recipient-bound**. Resending revokes the prior pending token.
- The invite link is returned **once** (`inviteLink`) to the inviter. **Email delivery is not configured** — invitations are link-only, and the UI must say so honestly (same rule as B06). Suggested frontend accept route: `/institutions/invite?token=...`.
- Accepting places the user into the institution (and cohort/department/program when specified on the invitation) with the invited role; rank rules apply at invite creation, so nobody can invite above their own rank (owner excepted).

## No account creation
Invitations never create accounts or passwords. The invitee authenticates with their own Aptiverse account; bulk enrollment follows the same rule (see `bulk-enrollment.md`).
