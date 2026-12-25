# B18 Launch Checklist (DRAFT — coordinator owns final verdict)

Status key: [x] done in B18 · [ ] open · [G] gated on provisioning/
decision. Nothing here authorises deploy/purchase by itself.

## Code / verification
- [ ] Full regression after B18 parts 1–3 (coordinator gate B18.66):
      unit + integration + e2e + typecheck + lint + build.
- [ ] `pnpm db:validate` + `prisma generate` + migrate deploy on a real
      DB (includes `20270102000000_b18_outbox`); seed idempotency.
- [ ] First CI run green incl. new supply-chain + docker jobs; triage
      `pnpm audit` backlog, then make audit blocking; pin actions by SHA.
- [ ] Two-instance realtime test before any horizontal claim (phase-11).
- [ ] k6 against staging with seeded volume (phase-18); EXPLAIN top
      queries (phase-04).

## Infrastructure [G]
- [ ] Choose tier (phase-22); verify current free/paid limits at signup.
- [ ] Provision: web host, API host, worker service, managed PG,
      R2/S3 bucket (private, versioning), domain + TLS, email domain
      (SPF/DKIM/DMARC + webhook), Redis if >1 instance.
- [ ] Migrate legacy upload paths to object-storage adapter + quarantine
      + scanStatus; provision malware scanner or keep uploads off.
- [ ] Backups: provider PITR + daily encrypted logical dump off-host;
      restore drill at production-like volume; record RTO.
- [ ] Observability: error tracking, uptime check on /health/ready,
      log drain, alert owner. Only then quote SLOs.
- [ ] Deploy workflow: fill release steps, set DEPLOY_ENABLED, GitHub
      Environment reviewers, APP_RELEASE=git SHA.

## Security / legal
- [ ] Rotate every secret ever pasted in chat / shipped in old ZIPs
      (admin password, tokens); confirm old ZIP deleted.
- [ ] DPDP + terms/privacy professional review (phase-23); grievance
      contact; breach procedure with named owner.
- [ ] Admin MFA enrolled; demo accounts absent in production;
      registration/maintenance switches tested.

## Product honesty at launch
- [ ] AI labelled unavailable/simulation; execution labelled gated;
      email copy says "sent" not "delivered"; pilot limits stated to
      users; no compliance/SLO/capacity claims without measurement.
