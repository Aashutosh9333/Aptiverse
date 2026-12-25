# B08 Account Lifecycle
States: active → deactivated → active; active/deactivated →
deletion_pending → deleted (or cancel back). Deactivation: confirm +
recent auth, profile hidden/discovery+messaging off, all sessions+sockets
revoked, data preserved, reactivate by signing in. Deletion: explicit
DELETE confirmation + recent auth, grace period (default 14 days,
env-tunable), other sessions revoked, cancel anytime in grace, then the
processor (admin endpoint/operator cron; no in-process scheduler claimed)
deletes/anonymizes per retention-policy.md. Lifecycle gate: non-active
users can reach only `/me/settings*` (403 ACCOUNT_DEACTIVATED /
ACCOUNT_DELETION_PENDING elsewhere). Applications/reviews/org/moderation
records follow the per-entity policy, never blind cascade.
