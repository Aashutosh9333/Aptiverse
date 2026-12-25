# Timing

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Server startedAt/deadlineAt authoritative; frontend display only; refresh/clock cannot reset; pause extends deadline by paused duration; expiry enforced on read/submit paths. Automatic scheduler requires worker (documented).
