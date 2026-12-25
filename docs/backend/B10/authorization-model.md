# Authorization Model

Deny-by-default: every `/api/v1/admin/*` handler runs `withAdminActor` +
`requirePermission(...)`; denials return generic 403 and are best-effort
audited. Actor = platform role assignments (active, unexpired) plus the
legacy `User.role="admin"` mapping to SUPER_ADMIN (pre-B10 operators are
not locked out; new privilege only via explicit assignment). Organization,
curriculum, reviewer and recruiter roles grant no platform privilege.
52 `admin.*` permissions; 9 are privileged (custom roles containing them
require a super admin, and a custom role can never exceed its creator).
Self-privilege assignment is blocked, guest accounts cannot hold roles,
and the final super admin (including legacy admins) cannot be revoked.
Actor cache is bounded to 10s with in-process invalidation on writes and
legacy-role mismatch reload; cross-process revocation can lag ≤10s.
Hiding UI is never authorization; the frontend matrix is advisory only.
