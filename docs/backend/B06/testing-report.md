# B06 Testing Report (24 Dec 2026, sandbox)

Baseline B05: unit 84, integration 95, e2e 34, OpenAPI 206 paths/249 ops,
84 models. After B06: **unit 95/95, integration 109/109, e2e 40/40,
OpenAPI 265 paths/323 ops, 103 models.** Lint clean, typecheck 8/8
workspaces, `prisma validate` valid, solo web production build passes,
seed idempotent ×2 (see seed-migration-report.md).

## Unit (`tests/unit/b06-recruitment.test.ts`, 11)
Exact 14×6 permission matrix; platform roles grant no org permissions;
Limited definitions present/substantive; stage order/mapping/terminal;
stage movement + status→stage; candidate machine terminal/hired rules;
protected-term detection ("manager" does not trip "age"); audit metadata
sanitization; invitation token randomness/hash; viewer DTO email hiding.

## Integration (`tests/integration/b06-recruitment.test.ts`, 14, real PG/API)
Six roles + matrix enforcement, admin escalation denial, last owner,
transfer permission, outsider 404, viewer denial; invitations
(recipient-bound, resend revokes, single-use, hash-only storage, expiry,
revoke); job create/publish split, sensitive screening rejection,
duplicate with zero candidates, preview scope, revisions; pipeline counts,
cross-org isolation, manager/viewer scope, search; hiring-team scope +
limited team roles + workload, viewer summary-only, interviewer review
without move/document, manager document download + PDF preview + audit;
stage move, internal-note hiding, stale-version 409, shortlist, offer/
hired gates, notes team/private/author, protected tag rejection, tag
filter; evaluations draft privacy/immutability/no auto-decision; interview
scheduling/conflicts/feedback privacy/immutability/candidate sync;
information-request round trip; full offer lifecycle incl. revision of
sent offer, acceptance ≠ hired, confirm-hiring; bulk tag/assign/reject
dedupe + per-item results, minimal-PII export, viewer export denial;
dashboard/analytics from actual rows with definitions, interviewer
analytics denial, viewer aggregate without compensation, audit
owner/admin-only + no secret content + DB append-only trigger; member
suspension/removal revocation; platform org suspension read-only +
catalogue hiding; ownership transfer demotes previous owner.

## E2E (`tests/e2e/b06-recruitment.spec.ts`, 6, network-fulfilled)
P23 guest sign-in/no sample data; P23 signed-in dashboard metrics/jobs;
P24 board counts + accessible move persists exact payload; P25 snapshot/
resume/evidence/scorecard/reject; P22 offers + information-request sync;
P23/P24/P25 mobile (390px) + dark-mode no horizontal overflow. Live API
behaviour is covered by integration tests (B01–B05 pattern).
