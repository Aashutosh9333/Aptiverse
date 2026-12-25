# Seed & Migration Report

Migration `20261225000000_b10_admin_moderation_operations` applied to
the test DB; Prisma validate/generate pass. Models 148 → 175.
Idempotent seed verified (integration global setup seeds twice with
`SEED_DEMO_ACCOUNTS=false`): 5 system roles, 52 permissions, 12 flags,
21 config keys. System-role permission sets are re-asserted to the
matrix on seed; operator flag/config edits are preserved (upsert
`update:{}`). Demo admins and the labelled sample report/case exist
only under opt-in `SEED_DEMO_ACCOUNTS` + `SEED_DEMO_PASSWORD`, never
production. No hardcoded credentials anywhere.
