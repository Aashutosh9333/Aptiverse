"use client";
import { useState } from "react";
import { Card, LineChart } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

const SERIES = [
  { id: "registrationsByDay", label: "New Registrations" },
  { id: "learningActivityByDay", label: "Learning Activity" },
  { id: "submissionsByDay", label: "Submissions" },
] as const;

export function PlatformActivityChart() {
  const analytics = useOperationsStore((s) => s.analytics);
  const counts = useOperationsStore((s) => s.counts);
  const [series, setSeries] = useState<(typeof SERIES)[number]["id"]>("registrationsByDay");
  const rows = analytics?.[series] ?? [];
  const points = rows.map((r) => r.count);
  const peak = points.length ? Math.max(...points) : 0;
  return (
    <Card
      title="Platform Activity"
      desc="Daily counts over the last 30 days (UTC, actual rows)."
      action={
        <div className="flex flex-wrap gap-1 rounded-[10px] bg-surface-subtle p-1">
          {SERIES.map((s) => (
            <button key={s.id} onClick={() => setSeries(s.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${series === s.id ? "bg-surface text-ink shadow-sm" : "text-muted"}`}>
              {s.label}
            </button>
          ))}
        </div>
      }
    >
      <p className="mb-3 text-sm text-muted">
        Active users (30d): <strong className="text-ink">{Number(counts?.activeUsers30d ?? 0).toLocaleString("en-IN")}</strong>
        <span className="mx-3" />
        Peak day: <strong className="text-primary-strong">{peak.toLocaleString("en-IN")}</strong>
      </p>
      {rows.length
        ? <LineChart points={points} labels={rows.map((r) => r.day.slice(5))} />
        : <p className="text-sm text-muted">No activity in this period, or analytics permission is not granted for your role.</p>}
    </Card>
  );
}
