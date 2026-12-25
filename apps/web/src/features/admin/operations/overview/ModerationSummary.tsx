"use client";
import { Badge, Card, statusTone } from "../components/ops-ui";
import { useModerationQueue } from "../hooks/useModerationQueue";
import { useOperationsStore } from "../store/operations-ui.store";

export function ModerationSummary() {
  const { counts } = useModerationQueue();
  const cases = useOperationsStore((s) => s.cases);
  const setView = useOperationsStore((s) => s.setView);
  const open = cases.filter((c) => c.status === "Awaiting review" || c.status === "In investigation");
  return (
    <Card title="Moderation Queue" desc={`Total open cases: ${counts.open}`}>
      <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden>
        <span className="bg-error" style={{ width: `${(counts.high / Math.max(1, counts.open)) * 100}%` }} />
        <span className="bg-accent-purple" style={{ width: `${(counts.medium / Math.max(1, counts.open)) * 100}%` }} />
        <span className="bg-surface-subtle" style={{ width: `${(counts.low / Math.max(1, counts.open)) * 100}%` }} />
      </div>
      <p className="mt-2 flex justify-between text-xs text-muted">
        <span>High: {counts.high}</span><span>Medium: {counts.medium}</span><span>Low: {counts.low}</span>
      </p>
      <ul className="mt-3 divide-y divide-border/60">
        {open.slice(0, 3).map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
            <div>
              <p className="text-xs text-muted">{c.id}</p>
              <p className="text-sm font-medium text-ink">{c.title}</p>
            </div>
            <Badge tone={statusTone(c.priority)}>{c.priority}</Badge>
          </li>
        ))}
      </ul>
      <button onClick={() => setView("moderation")} className="mt-2 text-sm font-semibold text-primary-strong hover:underline">
        View All Cases →
      </button>
    </Card>
  );
}
