# B05 Testing Report

Baseline B04: unit 73 / integration 79 / e2e 27.
- Unit (`tests/unit/b05-jobs.test.ts`, +11): matching weights/levels/
  gaps/disclaimers, publication + application transition matrices,
  eligibility/expiry, screening types + rejections, safe URLs, slugs,
  signed document token scope/expiry.
- Integration (`tests/integration/b05-jobs.test.ts`, +16, real PG):
  org create/public DTO/member authz/viewer denial, platform
  verification, draft privacy, screening lock, catalogue filters,
  match/gaps/recommendations, saved idempotency/ownership, alerts,
  search inclusion/exclusion on pause, draft privacy vs recruiter,
  document sniffing/signed download/forgery, submission snapshot/
  idempotency/duplicate/notification, self-shortlist 403, internal-note
  hiding, interview schedule/read/reschedule, list/summary/analytics,
  external labelling, pause blocking + withdraw, expiry at submit.
  B01 search test updated (job is now a valid type).
- E2E (`tests/e2e/b05-jobs.spec.ts`, +7, network-fulfilled): P20
  catalogue + demo label, recommended sign-in, P21 match breakdown,
  guest alignment, P22 guest/signed-in + timeline, mobile+dark overflow.
Final: unit 84/84, integration 95/95, e2e 34/34. Lint, typecheck
(8 tasks), Prisma validate, solo production build pass. Demo seed
idempotency verified ×2 on throwaway shadow DB (2 orgs/4 jobs/0 apps).
