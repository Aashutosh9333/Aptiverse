# B04 Seed & Migration Report

Migration `20261224400000_b04_portfolio_profiles`: additive, applied to
test + dev DBs via `prisma migrate deploy`; generated with a throwaway
shadow DB (dropped after; test DB never used as shadow).
`prisma format` + `validate` pass.

Seed: demo profiles only inside the opt-in demo-account flow
(`SEED_DEMO_ACCOUNTS=true`, non-production, env-supplied password).
Demo learner: handle `demo-learner`, public published, self-reported
skills only (JavaScript/React/Node.js/PostgreSQL), labelled sample/demo.
Demo reviewer: `demo-reviewer`, draft/private. Create-if-absent: existing
demo profile/handle left untouched; if a real user owns a demo handle the
seed skips. No fabricated evidence or verified claims (verified demo
content would require real accepted reviews). Verified: seed run twice on
dev DB — second run left both profiles untouched (idempotent).
