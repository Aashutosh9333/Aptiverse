# B11 Authorization Matrix

Columns: SuperAdmin / Admin / Support / Moderator / User.
Public articles Y/Y/Y/Y/Y · Create ticket Y/Y/Y/Y/Y · Own tickets
Y/Y/Y/Y/Y · Assigned tickets Y/Y/Y/Limited/– · Assign Y/Y/Limited/–/– ·
Reply Y/Y/Y/Limited/Own · Internal notes Y/Y/Y/Limited/– · Resolve
Y/Y/Y/Limited/– · Manage articles Y/Y/Authorized/–/– · Publish articles
Y/Authorized/–/–/– · Publish policies Authorized/Authorized/–/–/–
(explicit permission) · Analytics Y/Y/Limited/–/–.

## Limited
- Moderator tickets: only tickets assigned to that moderator (scoped
  queries); reply/note/resolve those; no queue, no assigning, no analytics.
- Support assignment: claim unassigned for self, release own, escalate;
  cannot assign another person.
- Support analytics: operational counts only.

## Authorized
Named explicit permission required, never implied by role title:
`admin.help.write` (support managing articles), `admin.help.publish`
(admin publishing articles), `admin.policies.publish` (publishing
policies, + MFA/recent-auth). Granted/revoked via B10 custom roles,
audited. Super Admin holds publish permissions explicitly in its seeded
set. Auditor (outside matrix): read-only help/policies/status, no
ticket bodies, no writes. All enforced server-side and tested.
