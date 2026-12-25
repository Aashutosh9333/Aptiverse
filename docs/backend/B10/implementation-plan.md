# B10 Implementation Plan

Slices (each verified before the next claim):
1. Schema: 27 additive models + migration (checks, partial uniques,
   append-only audit trigger, hash chain) — no destructive change.
2. Authorization core: permission catalogue, system roles, actor loader
   (assignments + legacy admin mapping), deny-by-default guard, MFA +
   recent-auth gates, audit writer (hash-chained, redacted).
3. Admin module: bootstrap/overview/analytics, users, organizations,
   roles/permissions/assignments, content/engineering/hiring read models,
   security events.
4. Moderation: reporting, taxonomy/policies, queue, cases, assignment,
   evidence, notes, decisions, enforcement adapters, approvals, appeals,
   expiration/restoration processor.
5. Operations: config registry + maintenance/registration enforcement,
   feature flags, announcements, incidents, health, jobs, exports, support.
6. Enforcement propagation into messaging/jobs/applications/profile/search
   seams; suspended-user appeal-only access.
7. Seed (roles/permissions/flags/config always; demo admins/cases only
   opt-in labelled) + provisioning CLI (env-driven, audited, idempotent).
8. Frontend P30/P31 server wiring, mock deletion, role/matrix vocabulary.
9. Tests: unit (matrix/taxonomy/state machines/redaction/CSV/flags),
   integration (authz matrix, moderation lifecycle, approvals, appeals,
   config/flags, audit immutability), e2e P30/P31 network-fulfilled.
10. Docs (34 B10 files), OpenAPI, contracts, ER/dictionary, README, env.

Guardrails: least privilege, no escalation (custom roles ⊆ creator,
privileged perms super-only, no self-grant, final super-admin protected),
org roles never grant platform access, private org data stays private,
reasons required + audited, ordinary history non-destructive, no secrets
in DTOs/audit/exports, no unrestricted DB/SQL/shell, no auto-suspension
(report volume never enforces), AI mock/paid/unrelated untouched.
