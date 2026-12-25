# Database Design

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

275 -> 289 models (+14), migration 20261231000000_b16_practice additive. Immutable session snapshots/submissions, unique position/criterion, CHECK enums, indexes queue/owner/status.
