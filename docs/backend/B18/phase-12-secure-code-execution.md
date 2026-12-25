# B18 Phase 12 — Secure Code Execution (gate honestly)

## Verdict for this phase

**INCOMPLETE / PRODUCTION-GATED — unchanged.** No isolated execution
provider is provisioned in this environment, none was provisioned in
part 1, and no code was executed to "prove" anything. Default
`EXECUTION_PROVIDER=disabled`; run/submit return honest
`503 EXECUTION_UNAVAILABLE`; the UI labels example results illustrative.
Free-tier web/API hosting (Vercel/Render/Neon class) remains insufficient
alone for hostile arbitrary code. Enabling execution requires separately
provisioned isolated compute (self-hosted Judge0 recommended in B16, or a
managed sandbox), hardened as below, plus real execution verification.

## Boundary as audited

- API validates ownership/language/source (100 KB) / stdin (10 KB),
  quotas (max 3 active/user), rate limits (60/15 min), enqueues to PG,
  returns 202. Express never blocks on execution.
- `apps/runner` (separate process) claims with lease and forwards to the
  provider over HTTP. A separate process is **not** a sandbox; isolation
  lives in the provider host: no AptiVerse secrets/DB credentials, no
  docker socket, non-root workers, seccomp/AppArmor/gVisor/Firecracker
  class isolation, CPU/memory/process/wall/output limits, no network
  egress from sandboxes. Docker alone is not sufficient for hostile
  public code.
- No `eval`/`Function`/`vm`/`child_process` anywhere in API source.
- Hidden tests never serialize; only aggregate pass/fail groups persist.
  Infra failure = `SYSTEM_ERROR`, never a wrong answer.
- `test-fixture` provider is deterministic simulation for tests, refused
  in production, labelled `provider=test-fixture`. It must never be
  presented as real execution.

## Hardened in part 1 (adapter/queue, not the gate)

1. **Lease reclaim**: jobs stuck `RUNNING` past lease expiry are requeued
   (attempts < 3) or failed as `SYSTEM_ERROR/LEASE_EXPIRED`; previously
   they stranded forever. Heartbeat renews the lease every 20 s during
   provider execution. New `(status, leaseExpiresAt)` index (phase-04).
2. **Provider response cap**: 1 MB max body before JSON parse (was
   unbounded `res.json()`); output fields were already sanitized.
3. **Untrusted metric clamping**: provider runtime/memory must be finite,
   non-negative, capped — NaN/Infinity can no longer reach the DB.
4. **Judge0 limits**: wall-time, `max_processes_and_or_threads: 64`,
   `max_file_size` added to existing CPU/memory/`enable_network:false`.
5. **Piston limits**: run/compile CPU time and memory limits added
   (previously only timeouts). Piston still has no auth header support in
   the adapter — keep it on a private network if ever used.
6. **Error-code hygiene**: raw provider error text no longer persisted
   (could embed URLs/internals); mapped to a small stable code set.
7. **Test-case cap**: >50 test cases fails the job as infra error rather
   than running unbounded sequential provider calls.
8. **Env fail-fast**: judge0/piston without URL, or http URL in
   production, now refuse to boot instead of silently disabling
   (phase-06). This protects the API key + source code in transit.

## Threat model delta (extends B16 `threat-model.md`)

- Fork bombs / process floods → process limit (Judge0) + provider cgroups.
- Sleep/wall-clock abuse → wall-time limit + fetch timeout.
- Output floods → file-size limit + sanitize/truncate + response cap.
- Provider compromise/bug → response cap, metric clamping, generic error
  codes, no secrets on provider host, https in production.
- Worker death mid-job → lease reclaim with bounded attempts.
- Queue flooding → per-user active cap + rate limits (existing); global
  queue depth alerting is an operations item for part 2/3.
- Still open: SQL execution (needs disposable isolated DB, never the
  AptiVerse PG), voice (no infra), per-language image/package policy,
  provider licence verification at provisioning time (Judge0 GPL-3.0,
  Piston MIT — B16 notes), and load/abuse testing against a real provider.
  None of these may be claimed until provisioned and verified.
