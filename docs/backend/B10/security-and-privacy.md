# Security & Privacy

Server-side authorization on every admin route; least privilege;
MFA + recent auth for enumerated high-risk actions (content removal,
permanent-suspension request/approve/execute, export request/download,
sensitive config, incident write, flag write, privileged role
management, evidence revocation); 403 `MFA_REQUIRED` when not enrolled.
Recent-auth password verified server-side (`POST /admin/reauth`), held
only transiently in memory, never persisted/logged. No privilege
escalation (custom-role ceiling, self-assignment block, final super
admin protection). Private org boundaries preserved; reporter identity
redacted; DTO field filtering; audit redaction; IP masking; rate limits
on sensitive/report endpoints; strict Zod schemas (unknown keys
rejected); mass-assignment safe; CSV injection escaping; path-confined
exports. Suspended-user ban gate is DB-checked (session user lacks ban
fields) with appeals-only access. Known smell: export download password
in query string (see exports-and-retention.md).
