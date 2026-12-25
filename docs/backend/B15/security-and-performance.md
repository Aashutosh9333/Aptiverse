# Security & Performance

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

Auth + full-account gate, ownership in-query, Zod validation, CSRF via
existing middleware, XSS-safe structured content, rate limits
(write/export), revision concurrency, safe filenames, renderer fetches
nothing external. Bounded queries (jobs 100, history 50), indexes on
owner/status/goal. Query-plan inspection deferred to B18 full pass.
