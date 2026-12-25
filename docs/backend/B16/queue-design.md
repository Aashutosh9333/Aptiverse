# Queue Design

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

PG queue, QUEUED->RUNNING->COMPLETED/FAILED, lease+heartbeat fields, attempts, admin bounded retry (<3), idempotency key on submission, max 3 active/user. Dead-letter = FAILED + admin health. Scheduler expiry deferred to worker hardening.
