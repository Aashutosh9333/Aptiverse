# Provider Evaluation

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Judge0 (GPL-3.0 self-host, isolate sandbox, mature, heavier ops) vs Piston (MIT, Docker-based, lighter, Docker alone insufficient for hostile public code) vs custom runner (highest ops/risk). Decision: provider-independent adapter, self-hosted Judge0 recommended for production; Piston acceptable local/trusted pilot with hardening. No paid dependency. Verify licenses at provisioning time.
