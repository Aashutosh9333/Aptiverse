# B15 Implementation Plan

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

Orchestration layer: missing skill->B09, practical->B02, evidence->B03,
profile->B04, jobs->B05, research->B13, academic->B14, interview->B16,
AI->B17 (skipped for now). Modules: career/core.ts (pure rules),
service.ts (cross-module aggregation), routes.ts (76 operations),
seed-data.ts (22 roles, 6 templates). pdf-lib 1.17.1 (MIT) added.
