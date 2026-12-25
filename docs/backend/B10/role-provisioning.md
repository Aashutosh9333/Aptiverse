# Role Provisioning

No public admin signup, no hardcoded admin, no default credential.
Bootstrap: `pnpm --filter @aptiverse/api provision-admin` with
`ADMIN_PROVISION_EMAIL` (account must already exist, guests rejected),
`ADMIN_PROVISION_ROLE` (default SUPER_ADMIN) and required
`ADMIN_PROVISION_REASON`. Idempotent, audited as actor role
`provisioning-cli`, non-zero exit on failure. The operator must enrol
TOTP next: high-risk actions return 403 `MFA_REQUIRED` until enrolled
(MFA is never simulated). Demo admins exist only under opt-in
`SEED_DEMO_ACCOUNTS` + `SEED_DEMO_PASSWORD`, never in production.
Ongoing assignment/revocation is super-admin only with MFA + recent auth
+ reason + audit (see authorization-model.md).
