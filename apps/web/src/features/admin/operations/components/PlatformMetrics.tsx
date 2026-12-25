"use client";
import { useOperationsOverview } from "../hooks/useOperationsOverview";
import { Card } from "./ops-ui";

export function PlatformMetrics() {
  const { metrics } = useOperationsOverview();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {metrics.map((m) => (
        <Card key={m.id} className="!p-4">
          <p className="text-xs font-medium text-muted">{m.label}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-ink">{m.value}</p>
          <p className={`mt-1 text-xs ${m.tone === "success" ? "text-success-strong" : m.tone === "error" ? "text-error-strong" : "text-muted"}`}>{m.sub}</p>
        </Card>
      ))}
    </div>
  );
}
