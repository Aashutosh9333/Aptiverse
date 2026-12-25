# Job Publication Lifecycle

DRAFT → PUBLISHED ⇄ PAUSED → CLOSED → (reopen) PUBLISHED; any →
ARCHIVED (terminal). Authorized org roles only; optimistic version +
status guard; every transition writes JobStatusHistory; same-state
publish is idempotent. Publish requires title/description, future
deadline, external URL for external method. Public eligibility =
PUBLISHED and deadline in future (or none): catalogue, company jobs,
search, recommendations and application submission all re-check it.
Paused/closed/expired jobs stay readable by direct link (honest closed
state, existing applicants keep access) but accept no applications;
draft/archived are org-private (404 publicly). Screening questions
editable in DRAFT only — no retroactive changes; answers also snapshot
prompt/type at submission.
