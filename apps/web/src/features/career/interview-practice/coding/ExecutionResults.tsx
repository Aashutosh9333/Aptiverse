"use client";
import { Badge } from "../components/interview-ui";
import type { ExecutionJobDto } from "../services/interview.api";
import type { TestResult } from "./TestCasePanel";

export interface ExecutionView {
  /** Demo-only illustrative browser results. */
  results: TestResult[] | null;
  error: string;
  /** Live execution job (queued/running/terminal) from the API. */
  job?: ExecutionJobDto | null;
  jobStatus?: string | null;
  /** Honest unavailable message (EXECUTION_UNAVAILABLE) — never fake results. */
  unavailable?: string | null;
}

export function ExecutionResults({ results, error, job, jobStatus, unavailable }: ExecutionView) {
  if (unavailable) {
    return (
      <div className="rounded-xl bg-warning-soft p-4" role="status">
        <p className="flex items-center gap-2 text-sm font-semibold text-warning-strong">
          Code execution unavailable <Badge tone="warning">EXECUTION_UNAVAILABLE</Badge>
        </p>
        <p className="mt-1 text-sm text-warning-strong">{unavailable}</p>
        <p className="mt-1 text-xs text-warning-strong">
          Your code is saved with your session answers. No result is shown because
          no isolated execution provider ran it — results are never simulated.
        </p>
      </div>
    );
  }
  if (job || jobStatus) {
    const status = (job?.status ?? jobStatus ?? "QUEUED").toUpperCase();
    const terminal = ["COMPLETED", "FAILED", "ERROR", "DONE", "FINISHED", "CANCELLED"].includes(status);
    return (
      <div className="rounded-xl border border-border p-4" role="status">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          Execution {terminal ? "result" : status === "RUNNING" ? "running…" : "queued…"}
          <Badge tone={terminal ? (job?.outcome?.toUpperCase().includes("ACCEPT") || job?.outcome?.toUpperCase() === "PASSED" ? "success" : "warning") : "pill"}>
            {job?.outcome ?? status}
          </Badge>
          {job?.testsTotal != null ? (
            <Badge tone={job.testsPassed === job.testsTotal ? "success" : "warning"}>
              {job.testsPassed ?? 0}/{job.testsTotal} tests passed
            </Badge>
          ) : null}
        </p>
        {!terminal ? <p className="mt-2 text-sm text-muted">Waiting for the execution provider…</p> : null}
        {(job?.testGroups ?? []).length ? (
          <ul className="mt-3 space-y-1.5 text-sm">
            {(job?.testGroups ?? []).map((g) => (
              <li key={g.name} className="flex items-center gap-2">
                <Badge tone={g.passed === g.total ? "success" : "error"}>{g.passed}/{g.total}</Badge>
                <span className="text-ink">{g.name}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {job?.compileOutput ? <pre className="mt-3 overflow-x-auto rounded-lg bg-surface-subtle p-3 font-mono text-xs text-ink">{job.compileOutput}</pre> : null}
        {job?.stdout ? <div className="mt-3"><p className="text-xs font-semibold uppercase text-muted">stdout</p><pre className="mt-1 overflow-x-auto rounded-lg bg-surface-subtle p-3 font-mono text-xs text-ink">{job.stdout}</pre></div> : null}
        {job?.stderr ? <div className="mt-3"><p className="text-xs font-semibold uppercase text-muted">stderr</p><pre className="mt-1 overflow-x-auto rounded-lg bg-error-soft p-3 font-mono text-xs text-error-strong">{job.stderr}</pre></div> : null}
        {terminal && (job?.runtimeMs != null || job?.memoryKb != null) ? (
          <p className="mt-3 text-xs text-muted">
            {job.runtimeMs != null ? `Runtime ${job.runtimeMs} ms` : ""}
            {job.runtimeMs != null && job.memoryKb != null ? " · " : ""}
            {job.memoryKb != null ? `Memory ${job.memoryKb} KB` : ""}
          </p>
        ) : null}
      </div>
    );
  }
  if (error) return <div className="rounded-xl bg-error-soft p-4"><p className="text-sm font-semibold text-error-strong">Execution error</p><pre className="mt-1 overflow-x-auto font-mono text-xs text-error-strong">{error}</pre></div>;
  if (!results) return <p className="text-sm text-muted">Run the sample tests to see results here. In this demo, code runs in your browser only — this is not isolated server execution.</p>;
  const passed = results.filter((r) => r.pass).length;
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">Results <Badge tone={passed === results.length ? "success" : "warning"}>{passed}/{results.length} passed</Badge> <Badge tone="warning">Illustrative example</Badge></p>
      <ul className="mt-3 space-y-2">
        {results.map((r) => (
          <li key={r.name} className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tone={r.pass ? "success" : "error"}>{r.pass ? "Pass" : "Fail"}</Badge>
            <span className="font-medium text-ink">{r.name}</span>
            <span className="font-mono text-xs text-muted">{r.input} → expected {r.expected}, got {r.actual}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Illustrative example results from browser-run sample tests (demo). Signed-in sessions use the server execution provider, or report EXECUTION_UNAVAILABLE when none is configured.</p>
    </div>
  );
}
