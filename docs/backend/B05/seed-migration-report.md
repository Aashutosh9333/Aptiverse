# Seed & Migration Report

Migration `20261224500000_b05_jobs_applications`: additive, 15 tables,
checks/partial uniques/FTS; diff generated against throwaway shadow DB
(`aptiverse_shadow_b05`, dropped after; test DB never used as shadow).
Verified: migrate deploy on fresh shadow + full integration suite
(migrate deploy + seed ×2 in global setup).

Demo seed (opt-in `SEED_DEMO_ACCOUNTS=true`, never production, password
from env): demo-recruiter account, 2 fictional demo organizations,
4 demo vacancies (2 native published, 1 external published, 1 paused),
screening questions on native published jobs, demo candidate =
demo-learner with self-reported skills. All `isDemo=true`, labelled
fictional in API/UI/search. Create-if-absent by stable slug: re-seed
verified idempotent (exists/left untouched), no applications/decisions/
interviews fabricated, no real vacancies implied. Production seed
creates no organizations/jobs.
