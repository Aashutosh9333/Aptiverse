# Execution API

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

POST run/submit-code -> 202 {jobId} or 503 EXECUTION_UNAVAILABLE. GET job -> status/outcome/stdout/stderr/compile/runtime/memory/test aggregates. Custom stdin for run only, no official score.
