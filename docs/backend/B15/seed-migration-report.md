# Seed Migration Report

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

22 roles + versioned requirements + canonical skills (incl. extra tech
skills for JD keyword extraction), 6 templates. Idempotent upserts,
stable ids, no real-user overwrite, no fabricated offers/placement.
Verified seed x2 on fresh DB.
