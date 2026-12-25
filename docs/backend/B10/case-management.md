# Case Management (P31)

Case aggregate by ID or public ID: reports (reporter redacted), evidence,
policies, notes, timeline, audit slice, decisions, enforcement, appeals,
prior-case count. Auditor limited aggregate hides notes, findings,
evidence bodies and reporter details. Notes: create/edit with
author-only edit and revision history; findings/escalation kinds;
never public, never exported to unauthorized roles. Decisions validate
policy refs, block self-cases, require MFA for removal/permanent
request, recent auth for temporary suspension (moderator cap 30 days,
admin 365), execute transactionally with idempotency, and separate
findings / decision / execution. Collaborators, information requests,
merge and draft-saving are honestly unavailable in UI copy rather than
simulated.
