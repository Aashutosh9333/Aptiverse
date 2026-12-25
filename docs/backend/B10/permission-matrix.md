# Permission Matrix (authoritative, 5×13)

| Capability | SuperAdmin | Admin | Moderator | Support | Auditor |
|---|---|---|---|---|---|
| Dashboard | Y | Y | Limited | Limited | Y |
| Users | Y | Y | Limited | Limited | Read |
| Privileged roles | Y | – | – | – | Read |
| Permissions | Y | – | – | – | Read |
| Organizations | Y | Y | Limited | – | Read |
| Reports | Y | Y | Y | Limited | Read |
| Investigation | Y | Y | Y | – | Limited |
| Content removal | Y | Y | Y | – | – |
| Temporary suspension | Y | Y | Limited | – | – |
| Permanent suspension | Approval | Approval | – | – | – |
| Appeals | Y | Y | Authorized | – | Read |
| Configuration | Y | Limited | – | – | Read |
| Audit | Y | Limited | Limited | – | Y |

Server keys: SUPER_ADMIN / PLATFORM_ADMIN / MODERATOR / SUPPORT_AGENT /
AUDITOR. **Y/Full** = full capability, still subject to MFA, recent-auth,
reason and approval gates. **Limited** = scoped subset per row (moderator
temporary suspension is case-bound only, ≤30 days; limited user DTOs hide
email; limited audit hides before/after; platform-admin config is
non-sensitive keys only). **Authorized** = moderator appeals only when
assigned or claimable from the unassigned queue, never own decision.
**Read** = GET-only field-filtered DTO; writes 403 (Auditor is read-only
everywhere). **Approval** = dual control; no single actor permanently
suspends. **–** = generic 403. The matrix is unit-tested cell-by-cell
(`tests/unit/b10-admin.test.ts`) and served by `GET /admin/permissions`.
