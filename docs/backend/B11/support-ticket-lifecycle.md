# Support Ticket Lifecycle

States: OPEN → ASSIGNED → IN_PROGRESS ⇄ WAITING_USER / WAITING_INTERNAL
→ RESOLVED → CLOSED; RESOLVED/CLOSED → OPEN on reopen. A reply alone
never resolves. Resolution requires a summary; close/reopen require a
reason. Every transition writes an immutable `SupportTicketEvent` with
actor, in a transaction, with optimistic version checks.

Categories: account, security, learning, project, review, portfolio,
recruitment, technical, privacy, bug, feature, other. Bug tickets
require actual behaviour or reproduction steps; browser/OS are explicit
fields, never silently collected. Creation is rate-limited, idempotent
(optional key) and deduped per owner/subject/category/UTC day.
Confirmation shows the public ticket number; no response-time promise
is made (no approved SLA exists). Guest recovery uses a one-time token
(hash stored, 30-day TTL); the ticket number alone grants no access.
