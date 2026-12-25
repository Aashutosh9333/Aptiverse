"use client";
import { Badge, Card, EmptyState } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function ReviewerWorkload() {
  const reviewers = useOperationsStore((s) => s.reviewers);
  return (
    <Card title="Reviewer Workload" desc="Active review assignments per reviewer (actual).">
      {reviewers.length === 0
        ? <EmptyState title="No active reviewers" desc="No review assignments are currently active." />
        : (
          <ul className="space-y-4">
            {reviewers.map((r) => (
              <li key={r.name}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{r.name}</span>
                  <span className="text-muted">{r.active}/{r.capacity} active · {r.completed30d} done (30d) · median {r.medianHours}h</span>
                  {r.active >= r.capacity ? <Badge tone="error">At capacity</Badge> : null}
                </div>
                <div className="h-2.5 rounded-full bg-surface-subtle">
                  <div className={`h-2.5 rounded-full ${r.active >= r.capacity ? "bg-error" : "bg-primary"}`}
                    style={{ width: `${Math.min(100, (r.active / Math.max(r.capacity, 1)) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}
