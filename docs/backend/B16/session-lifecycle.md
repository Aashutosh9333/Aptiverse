# Session Lifecycle

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

CREATED/READY->IN_PROGRESS<->PAUSED->SUBMITTED->COMPLETED; CANCELLED/EXPIRED/EVALUATION_FAILED. Immutable selection snapshot, duplicate-safe creation transaction.
