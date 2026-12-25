// B16 execution provider adapter.
//
// SECURITY BOUNDARY: untrusted code NEVER executes in the API or web
// process (no eval/Function/vm/child_process anywhere in this module).
// Execution is delegated to a separately provisioned isolated service:
// - disabled (default): honest EXECUTION_UNAVAILABLE, no job runs.
// - judge0 / piston: self-hosted isolated sandbox over HTTP. The
//   provider host must have no AptiVerse DB credentials/secrets, no
//   docker socket, non-root workers, CPU/memory/process/wall/output
//   limits, no network egress from sandboxes. Docker alone is NOT
//   treated as sufficient isolation for hostile public code; the
//   operator must harden (seccomp/AppArmor/gVisor/Firecracker or a
//   managed sandbox) before enabling publicly.
// - test-fixture: deterministic provider for automated tests ONLY.
//   Refused when NODE_ENV=production. Never presented as real results
//   to users; results are labelled provider=test-fixture.
import { env } from "../../config/env.js";
import { mapOutcome, sanitizeOutput } from "./core.js";

export interface ExecutionRequest {
  language: string;
  sourceCode: string;
  stdin: string;
  timeLimitMs: number;
  memoryLimitKb: number;
}
export interface ExecutionResult {
  outcome: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  runtimeMs: number | null;
  memoryKb: number | null;
  providerStatus: string;
}
export interface ExecutionProvider {
  name: string;
  available: boolean;
  label: string;
  execute(req: ExecutionRequest): Promise<ExecutionResult>;
}

const JUDGE0_LANG: Record<string, number> = {
  javascript: 63, typescript: 74, python: 71, java: 62, c: 50,
  cpp: 54, go: 60, rust: 73, csharp: 51,
};
const PISTON_LANG: Record<string, string> = {
  javascript: "javascript", typescript: "typescript", python: "python",
  java: "java", c: "c", cpp: "c++", go: "go", rust: "rust", csharp: "csharp",
};

const MAX_PROVIDER_RESPONSE_BYTES = 1_000_000;

async function fetchJson(url: string, init: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.EXECUTION_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error(`provider HTTP ${res.status}`);
    // B18: cap the provider response before parsing — a compromised or
    // buggy provider must not be able to OOM the runner with a huge body.
    // (Output fields are additionally sanitized/truncated downstream.)
    const text = await res.text();
    if (text.length > MAX_PROVIDER_RESPONSE_BYTES) {
      throw new Error("provider response too large");
    }
    return JSON.parse(text) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

/** Provider-reported numbers are untrusted: clamp to sane finite ints. */
function clampMetric(value: unknown, max: number): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(Math.round(n), max);
}

function judge0Provider(base: string): ExecutionProvider {
  return {
    name: "judge0", available: true,
    label: "Isolated Judge0 execution service",
    async execute(req) {
      const languageId = JUDGE0_LANG[req.language];
      if (!languageId) throw new Error("UNSUPPORTED_LANGUAGE");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (env.EXECUTION_PROVIDER_API_KEY) {
        headers["X-Auth-Token"] = env.EXECUTION_PROVIDER_API_KEY;
      }
      const body = await fetchJson(`${base}/submissions?wait=true`, {
        method: "POST", headers,
        body: JSON.stringify({
          language_id: languageId,
          source_code: req.sourceCode,
          stdin: req.stdin,
          cpu_time_limit: Math.max(1, Math.ceil(req.timeLimitMs / 1000)),
          // B18: wall-clock, process and file-size limits in addition to
          // CPU/memory, so sleep/fork/output floods are bounded too.
          wall_time_limit: Math.max(2, Math.ceil(req.timeLimitMs / 1000) + 2),
          memory_limit: req.memoryLimitKb,
          max_processes_and_or_threads: 64,
          max_file_size: 1024,
          enable_network: false,
        }),
      }) as Record<string, unknown>;
      const status = (body.status as { description?: string } | undefined)?.description ?? "";
      return {
        outcome: mapOutcome(status),
        stdout: sanitizeOutput(String(body.stdout ?? "")),
        stderr: sanitizeOutput(String(body.stderr ?? "")),
        compileOutput: sanitizeOutput(String(body.compile_output ?? "")),
        runtimeMs: clampMetric(Number(body.time ?? NaN) * 1000, 600_000),
        memoryKb: clampMetric(body.memory, 16_777_216),
        providerStatus: status,
      };
    },
  };
}

function pistonProvider(base: string): ExecutionProvider {
  return {
    name: "piston", available: true,
    label: "Isolated Piston execution service",
    async execute(req) {
      const language = PISTON_LANG[req.language];
      if (!language) throw new Error("UNSUPPORTED_LANGUAGE");
      const body = await fetchJson(`${base}/api/v2/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language, version: "*",
          files: [{ content: req.sourceCode }],
          stdin: req.stdin,
          run_timeout: req.timeLimitMs,
          compile_timeout: req.timeLimitMs,
          // B18: Piston previously received no memory/CPU limits at all.
          run_cpu_time: req.timeLimitMs,
          compile_cpu_time: req.timeLimitMs,
          run_memory_limit: req.memoryLimitKb * 1024,
          compile_memory_limit: req.memoryLimitKb * 1024,
        }),
      }) as { compile?: { output?: string; code?: number };
              run?: { stdout?: string; stderr?: string; code?: number; signal?: string } };
      const compileFailed = body.compile && body.compile.code !== 0;
      const run = body.run ?? {};
      const outcome = compileFailed ? "COMPILE_ERROR"
        : run.signal === "SIGKILL" ? "TIME_LIMIT_EXCEEDED"
        : run.code === 0 ? "ACCEPTED" : "RUNTIME_ERROR";
      return {
        outcome,
        stdout: sanitizeOutput(run.stdout ?? ""),
        stderr: sanitizeOutput(run.stderr ?? ""),
        compileOutput: sanitizeOutput(body.compile?.output ?? ""),
        runtimeMs: null, memoryKb: null,
        providerStatus: outcome,
      };
    },
  };
}

/** Deterministic test provider. It does NOT run code; it simulates
 *  provider responses for queue/scoring tests (source containing
 *  "FIXTURE_PASS" echoes stdin; "FIXTURE_COMPILE_ERROR" fails compile;
 *  otherwise echoes empty). Test-env only. */
function testFixtureProvider(): ExecutionProvider {
  return {
    name: "test-fixture", available: true,
    label: "Deterministic test fixture (not real execution)",
    async execute(req) {
      if (req.sourceCode.includes("FIXTURE_COMPILE_ERROR")) {
        return { outcome: "COMPILE_ERROR", stdout: "", stderr: "",
          compileOutput: "fixture compile error", runtimeMs: 1,
          memoryKb: 1024, providerStatus: "Compilation Error" };
      }
      const stdout = req.sourceCode.includes("FIXTURE_ECHO") ? req.stdin : "";
      return { outcome: "ACCEPTED", stdout, stderr: "", compileOutput: "",
        runtimeMs: 1, memoryKb: 1024, providerStatus: "Accepted" };
    },
  };
}

export function executionProvider(): ExecutionProvider {
  const kind = env.EXECUTION_PROVIDER;
  if (kind === "test-fixture") {
    if (env.NODE_ENV === "production") {
      return { name: "disabled", available: false,
        label: "Execution unavailable (test fixture refused in production)",
        execute: async () => { throw new Error("EXECUTION_UNAVAILABLE"); } };
    }
    return testFixtureProvider();
  }
  if ((kind === "judge0" || kind === "piston") && env.EXECUTION_PROVIDER_URL) {
    return kind === "judge0"
      ? judge0Provider(env.EXECUTION_PROVIDER_URL)
      : pistonProvider(env.EXECUTION_PROVIDER_URL);
  }
  return {
    name: "disabled", available: false,
    label: "Code execution is not configured. An isolated execution service must be provisioned before run/submit can produce real results.",
    execute: async () => { throw new Error("EXECUTION_UNAVAILABLE"); },
  };
}
