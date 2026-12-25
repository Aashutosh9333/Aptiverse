# Threat Model

Status: core implemented build-only (full regression after B18). Secure execution INCOMPLETE / production-gated: no isolated provider configured in sandbox, run/submit return honest 503. Not production, not deployed. B17 AI skipped for now.

Hostile code: fork bombs, network exfil, filesystem escape, secret theft, resource exhaustion, output floods. Controls: provider isolation (seccomp/cgroups/non-root/read-only/no network/no secrets/no docker socket), limits, sanitization, quotas, rate limits, audit. Inadequate isolation = execution unavailable. Docker alone insufficient.
