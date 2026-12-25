"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function AIUsageMetrics() {
  const note = useOperationsStore((s) => s.aiUsageNote);
  const tiles = [
    { label: "Requests (30d)", value: "—", sub: "No AI provider connected (B17)" },
    { label: "Tokens used", value: "—", sub: "Template tutor consumes no tokens" },
    { label: "Estimated cost", value: "₹0", sub: "No paid AI usage" },
    { label: "Alert threshold", value: "—", sub: "Set with B17 integration" },
  ];
  return (
    <div className="space-y-3">
      {note ? <p className="rounded-[10px] bg-surface-subtle px-3 py-2 text-sm text-muted">{note}</p> : null}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((t) => (
          <Card key={t.label} className="!p-4">
            <p className="text-xs font-medium text-muted">{t.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{t.value}</p>
            <p className="mt-0.5 text-xs text-muted">{t.sub}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
