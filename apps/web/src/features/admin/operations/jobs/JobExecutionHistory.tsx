"use client";
import { Badge, statusTone } from "../components/ops-ui";
import type { BackgroundJob } from "../types/operations.types";

export function JobExecutionHistory({ job }: { job: BackgroundJob }) {
  const attempts = Array.from({ length: Math.max(1, job.attempts) }, (_, i) => ({
    n: i + 1,
    status: i === job.attempts - 1 ? job.status : "Failed",
    at: i === job.attempts - 1 ? job.startedAt : "Earlier attempt",
  }));
  return (
    <ol className="space-y-2.5">
      {attempts.map((a) => (
        <li key={a.n} className="flex items-center justify-between rounded-[10px] border border-border px-3 py-2 text-sm">
          <span className="text-ink">Attempt {a.n} · <span className="text-muted">{a.at}</span></span>
          <Badge tone={statusTone(a.status)}>{a.status}</Badge>
        </li>
      ))}
    </ol>
  );
}
