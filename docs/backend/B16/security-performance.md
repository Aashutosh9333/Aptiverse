# Security & Performance

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Auth/ownership/tenant fields, Zod limits (source 100KB, stdin 10KB, output sanitized 64KB), rate limits, quotas, concurrency, hidden-test protection, audit. Bounded queries.
