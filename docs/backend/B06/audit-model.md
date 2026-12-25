# B06 Audit Model

`RecruitmentAuditLog` is append-only at the database level (trigger
`aptiverse_audit_append_only` rejects UPDATE/DELETE; integration-tested).
Rows: organizationId, actorId (nullable for system actions like offer
expiry), action, entityType/entityId, sanitized metadata, createdAt (UTC).

Audited: org/profile/member/invitation/ownership/suspension changes, job
create/edit/publication/duplicate, screening changes, team changes, stage
moves/decisions/bulk summaries, notes/tags existence (never content),
evaluation draft/submit, interview schedule/action/feedback submit, offer
create/approve/send/withdraw/expire/accept/decline, confirm-hiring,
document access, export, information requests.

Metadata sanitizer strips password/token/secret/resume/phone-like keys and
bounds values; note/evaluation/feedback bodies are never stored. Activity
feed (owner/admin/recruiter/manager, manager team-filtered) exposes action
+ timestamp only; full audit list is owner/admin only, paginated.
Retention: no automatic purge in B06; production retention is an operator
policy decision — the append-only guarantee means purge, if ever required,
is a deliberate migration-level operation, not an API action.
