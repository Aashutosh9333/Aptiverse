# B16 Implementation Plan

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

practice/core (registry/rubrics/scoring), provider (disabled/judge0/piston/test-fixture), service (PG queue+evaluation), routes (33 ops), seed-data (30/95/10), apps/runner worker. No code execution in API/web process.
