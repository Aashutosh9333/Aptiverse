# Notifications & Realtime

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

B07 notifications for invitation/evaluation; PG polling for job status; Socket.IO push deferred. Ownership-scoped, no cross-user/org leakage.
