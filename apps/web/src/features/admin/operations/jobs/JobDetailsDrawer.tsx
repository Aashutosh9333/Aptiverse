"use client";
import { useState } from "react";
import { Badge, Btn, DrawerShell, statusTone } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { BackgroundJob } from "../types/operations.types";
import { JobExecutionHistory } from "./JobExecutionHistory";
import { RetryJobDialog } from "./RetryJobDialog";

export function JobDetailsDrawer({ job, onClose }: { job: BackgroundJob; onClose: () => void }) {
  const jobs = useOperationsStore((s) => s.jobs);
  const [retryOpen, setRetryOpen] = useState(false);
  const live = jobs.find((j) => j.id === job.id) ?? job;
  return (
    <DrawerShell title={live.name} desc={`${live.id} · queue ${live.queue}`} onClose={onClose}>
      <div className="space-y-6">
        <div className="space-y-2 text-sm">
          <p className="flex justify-between"><span className="text-muted">Status</span><Badge tone={statusTone(live.status)}>{live.status}</Badge></p>
          <p className="flex justify-between"><span className="text-muted">Attempts</span><strong className="text-ink">{live.attempts}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Started</span><strong className="text-ink">{live.startedAt}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Duration</span><strong className="text-ink">{live.duration}</strong></p>
        </div>
        {live.error ? <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">{live.error}</p> : null}
        <section>
          <h4 className="mb-3 font-display font-bold text-ink">Execution history</h4>
          <JobExecutionHistory job={live} />
        </section>
        {live.status === "Failed" ? <Btn variant="primary" onClick={() => setRetryOpen(true)}>Retry job…</Btn> : null}
      </div>
      {retryOpen ? <RetryJobDialog job={live} onClose={() => setRetryOpen(false)} /> : null}
    </DrawerShell>
  );
}
