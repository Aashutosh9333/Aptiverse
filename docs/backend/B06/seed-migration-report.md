# B06 Seed & Migration Report

Migration `20261224600000_b06_recruitment_ats`: additive only (19 new
models, widened CHECKs, partial unique indexes, trigram indexes,
append-only audit trigger, interview org/job backfill). Generated with a
throwaway shadow database (dropped after verification); migration-owned
FTS/trigram drops from the diff were stripped so existing indexes/defaults
survive. `prisma migrate status`: 8 migrations, database up to date.
`prisma validate`: valid. Models 84 → 103.

Seed: `seedDemoRecruitment()` runs after demo jobs, only when the fictional
demo recruiter exists (opt-in `SEED_DEMO_ACCOUNTS=true`, non-production,
password from env). For fictional demo jobs only it ensures pipeline
stages + evaluation criteria and a hiring-team lead row. It seeds **no
candidates, applications, evaluations, interviews, offers or decisions**,
and never overwrites existing rows.

Verified 24 Dec 2026 on the sandbox test DB: seed run twice — second run
reports demo accounts/profiles/jobs already existing (left untouched) and
pipelines ready. Counts after: demo orgs 2, demo jobs 4, pipelines 4,
stages 40, criteria 20, hiring-team rows 4, demo applications 0, demo
offers 0. Production seed creates no demo accounts.
