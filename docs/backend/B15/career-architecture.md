# B15 Career Architecture

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

Modular monolith module `career/` (core/service/routes/seed-data).
PostgreSQL authoritative; TanStack Query server state, Zustand UI/demo
state. Signals read live from owning modules so evidence revocation
and privacy changes apply immediately.
