"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function FeatureFlagHistory() {
  const history = useOperationsStore((s) => s.flagHistory);
  return (
    <Card title="Flag Change History" desc="Every production change is versioned and audited.">
      <ul className="divide-y divide-border/60">
        {history.map((h) => (
          <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
            <span className="text-ink">
              <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-semibold">{h.flagKey}</code>
              <span className="ml-2">{h.change}</span>
            </span>
            <span className="text-xs text-muted">{h.by} · {h.at}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
