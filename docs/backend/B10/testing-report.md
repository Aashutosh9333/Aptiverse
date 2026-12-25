# Testing Report (observed 2026-12-24)

- Unit: 151/151 (139 baseline + 12 B10: exact 5×13 matrix, auditor
  read-only, support no enforcement, moderator assigned-only appeals,
  platform-admin cannot manage roles, 52-permission catalogue, taxonomy,
  case transitions, audit redaction/IP masking, CSV injection/public
  IDs, flag rollout/audience, typed config secret rejection).
- Integration (real PostgreSQL): 172/172 (156 baseline + 16 B10:
  RBAC gates, DTO filtering, self-privilege block, MFA_REQUIRED, report
  dedupe/no auto-enforcement, case lifecycle, claim conflict, notes,
  evidence snapshot, case-bound moderator suspension, session revocation,
  appeals-only suspended access, appeal independence, dual-control
  permanent suspension, config/flags/announcements/incidents/jobs,
  export approval + CSV safety, audit trigger + chain verify, support
  internal-note hiding, health/AI-unavailable). B05 org verification
  regression found and fixed (actor-cache legacy-role reload).
- E2E (network-fulfilled, B01–B09 pattern): 59/59 (54 + 5 B10 P30/P31
  gates, bootstrap, case aggregate, mobile overflow).
- Lint clean (root eslint + next lint), typecheck api/web/contracts,
  web build and api build pass solo.
Not claimed: live-browser verification, production load, worker
behaviour (none deployed).
