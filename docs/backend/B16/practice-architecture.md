# Practice Architecture

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Frontend -> API (validate/authorize) -> PG queue -> apps/runner -> isolated provider -> sanitized result -> evaluation. Modular monolith + separate worker process.
