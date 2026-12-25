# Seed and Migration Report

## Migration
- Name: `20261228000000_b14_institutions`.
- Type: **additive** — 21 new models (217 → 238 total), new columns (`Organization.capabilities`, invitation placement columns, `DiscussionThread.cohortId`, `Conversation.cohortId/organizationId`), extended check constraints, hand-appended constraints/triggers (append-only revisions, grade-points invariant), following the B12 generation pattern (`prisma migrate diff` + hand-appended SQL).
- Fresh deploy: **PASS** (migration applies cleanly to an empty database).
- `prisma validate` and `prisma generate`: PASS.

## Seed
- Contents: **2 fictional demo institutions**, **20 fictional users spanning all 11 institution roles**, **3 cohorts**, with grades, attendance, and completion records so every academic surface has real-shaped data.
- All seed identities/institutions are fictional demo data. Frontend rule: mock/sample presentation is allowed **only** from this demo seed and only in the labelled guest demo preview; authenticated users always see real API data with no sample fallback.
- Idempotency: seed run **twice, PASS** both times (re-running does not duplicate or corrupt demo data).

## What was not done
No production data migration (nothing deployed), no backfill of pre-existing organizations into institutions (capability/profile creation is an explicit act), and no research seed (B13 not built). Seed credentials, if any, follow platform seed conventions and are never documented here.
