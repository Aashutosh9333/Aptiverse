"use client";
import { useState } from "react";
import { Card, SampleNote, Select } from "../components/ops-ui";
import { useBackgroundJobs } from "../hooks/useBackgroundJobs";
import type { BackgroundJob } from "../types/operations.types";
import { BackgroundJobTable } from "./BackgroundJobTable";
import { JobDetailsDrawer } from "./JobDetailsDrawer";
import { RetryJobDialog } from "./RetryJobDialog";

/** State P30-N: background jobs. */
export function BackgroundJobManagement() {
  const { jobs, counts, status, setStatus } = useBackgroundJobs();
  const [selected, setSelected] = useState<BackgroundJob | null>(null);
  const [retrying, setRetrying] = useState<BackgroundJob | null>(null);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Background Jobs</h2>
        <p className="mt-1 text-sm text-muted">
          Queued {counts.queued} · Running {counts.running} · Completed {counts.completed.toLocaleString("en-IN")} · Failed {counts.failed} (recorded runs).
        </p>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4">
          <Select aria-label="Job status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
            {["All", "Queued", "Running", "Completed", "Failed"].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <BackgroundJobTable jobs={jobs} onSelect={setSelected} onRetry={setRetrying} />
      </Card>
      {selected ? <JobDetailsDrawer job={selected} onClose={() => setSelected(null)} /> : null}
      {retrying ? <RetryJobDialog job={retrying} onClose={() => setRetrying(null)} /> : null}
    </div>
  );
}
