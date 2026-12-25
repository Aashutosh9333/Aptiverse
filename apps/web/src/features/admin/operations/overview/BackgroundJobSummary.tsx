"use client";
import { Card } from "../components/ops-ui";
import { useBackgroundJobs } from "../hooks/useBackgroundJobs";
import { useOperationsStore } from "../store/operations-ui.store";
import { fmtNumber } from "../utils/formatOperationalMetrics";

export function BackgroundJobSummary() {
  const { counts } = useBackgroundJobs();
  const setView = useOperationsStore((s) => s.setView);
  const tiles = [
    { label: "Queued", value: counts.queued, cls: "bg-surface-subtle text-ink" },
    { label: "Running", value: counts.running, cls: "bg-pill text-primary-strong" },
    { label: "Completed", value: counts.completed, cls: "bg-success-soft text-success-strong" },
    { label: "Failed", value: counts.failed, cls: "bg-error-soft text-error-strong" },
  ];
  return (
    <Card title="Background Jobs"
      action={<button onClick={() => setView("background-jobs")} className="text-sm font-semibold text-primary-strong hover:underline">Manage Jobs →</button>}>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className={`rounded-xl px-4 py-3 ${t.cls}`}>
            <p className="text-xs font-medium opacity-80">{t.label}</p>
            <p className="font-display text-xl font-bold">{fmtNumber(t.value)}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
