# Application Lifecycle

DRAFT → SUBMITTED → UNDER_REVIEW → SHORTLISTED → INTERVIEW_SCHEDULED →
COMPLETED → OFFERED → HIRED; REJECTED/WITHDRAWN from active states;
HIRED/REJECTED/WITHDRAWN terminal. Candidates: create/resume private
draft, edit draft, discard draft, submit (explicit consent), withdraw,
request interview reschedule, track external applications
(self-labelled). Candidates cannot set employer statuses (403 guard).
Organization (B06 foundation): transitions + interview scheduling for
submitted applications only — drafts are invisible. Every transition:
server state-machine check, optimistic version, immutable
ApplicationStatusHistory (actor, candidateNote vs internalNote),
deduped notification. Duplicate native applications prevented by
partial unique index + idempotency key replay. External-method jobs
never create native submissions; external tracking never implies
employer receipt.
