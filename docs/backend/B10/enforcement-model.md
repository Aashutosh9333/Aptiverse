# Enforcement Model

Kinds: WARNING, RESTRICT_MESSAGING, RESTRICT_CONTENT, RESTRICT_PROFILE,
RESTRICT_JOB_POSTING, SUSPEND_TEMP, SUSPEND_PERMANENT, CONTENT_REMOVAL,
ORG_RESTRICTION (plus feature restriction via decisions). Adapters
capture `previousState` for exact restoration; reversing one action
checks other active actions before un-restricting/unbanning. Job removal
pauses the job and writes status history (applications preserved);
portfolio/resource/project visibility is reduced; topic/path archived or
drafted; organization suspended (read-only via existing guard).
Idempotency keys, notifications, audit and cache invalidation on every
apply/reverse. Expired enforcement is never effective (effective checks
exclude expired rows); an operator-triggered expiry job restores state —
there is no background worker yet. B08 voluntary deactivation/deletion
is separate; progress and applications are never deleted by enforcement.
Suspension revokes sessions; suspended users may reach appeal endpoints
only (DB-checked ban gate in auth middleware, 10s cache invalidated on
enforcement writes). Report volume never auto-suspends: threshold only
raises case priority.
