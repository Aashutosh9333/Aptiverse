# B06 Pipeline State Machine

Default stages (order): Applied → Screening → Shortlisted → Technical
Assessment → Technical Interview → HR Interview → Offer → Hired, plus
terminal Rejected and Withdrawn.

Candidate-status mapping: Applied=SUBMITTED, Screening=UNDER_REVIEW,
Shortlisted/Technical Assessment=SHORTLISTED, Technical Interview=
INTERVIEW_SCHEDULED only with a real scheduled/reschedule-requested
interview (otherwise SHORTLISTED), HR Interview=INTERVIEW_SCHEDULED with a
scheduled interview, COMPLETED with a completed interview and none
scheduled, otherwise SHORTLISTED; Offer=OFFERED (gated by sent/accepted
offer), Hired=HIRED (accepted offer + confirm-hiring), Rejected=REJECTED
(human reason + explicit confirmation), Withdrawn=WITHDRAWN
(candidate-only).

Rules: active stages may move forward/backward by human decision; terminal
stages never move; HIRED only from OFFERED; gated statuses require real
records (no fake interview/offer/hire states). Stage history and candidate
status history are append-only; `internalNote` is never serialized to
candidates. Pipeline config may rename/reorder active stages only — keys,
terminal stages and status mapping are immutable so history stays valid.

All moves go through `moveApplicationStage` (move/decision/bulk/B05
transition/interview sync/offer send+withdraw/confirm-hiring) with
optimistic version checks (stale → 409), candidate notification without
internal content, and audit. P24 drag-and-drop is optimistic with rollback
on error; an accessible select mirrors drag. Bulk move/tag/assign/reject:
max 50, deduped, per-item success/failure, bulk reject needs confirm +
reason. Export is minimal-PII CSV (id, name, stage, status, submitted,
assignee, tags; max 200, audited).
