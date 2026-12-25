"use client";
import { Badge, Btn, Cell, DataTable, EmptyState, Row, statusTone } from "../components/ops-ui";
import type { BackgroundJob } from "../types/operations.types";

export function BackgroundJobTable({ jobs, onSelect, onRetry }: {
  jobs: BackgroundJob[]; onSelect: (j: BackgroundJob) => void; onRetry: (j: BackgroundJob) => void;
}) {
  if (jobs.length === 0) return <EmptyState title="No jobs" desc="No recorded job runs with this status." />;
  return (
    <DataTable head={["Job", "Queue", "Status", "Attempts", "Started", "Duration", "Actions"]}>
      {jobs.map((j) => (
        <Row key={j.id} onClick={() => onSelect(j)}>
          <Cell><span className="font-semibold">{j.name}</span><br /><span className="text-xs text-muted">{j.id}</span></Cell>
          <Cell>{j.queue}</Cell>
          <Cell><Badge tone={statusTone(j.status)}>{j.status}</Badge></Cell>
          <Cell>{j.attempts}</Cell>
          <Cell className="text-muted">{j.startedAt}</Cell>
          <Cell>{j.duration}</Cell>
          <Cell>
            {j.status === "Failed"
              ? <Btn className="!px-2.5 !py-1 text-xs" onClick={(e) => { e.stopPropagation(); onRetry(j); }}>Retry</Btn>
              : <span className="text-xs text-muted">—</span>}
          </Cell>
        </Row>
      ))}
    </DataTable>
  );
}
