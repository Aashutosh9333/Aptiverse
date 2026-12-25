"use client";
import { Badge, Card } from "../components/ops-ui";
import { useSystemHealth } from "../hooks/useSystemHealth";
import { useOperationsStore } from "../store/operations-ui.store";
import { HEALTH_LABEL } from "../utils/calculateServiceStatus";

export function SystemHealthSummary() {
  const { services, overall } = useSystemHealth();
  const setView = useOperationsStore((s) => s.setView);
  return (
    <Card title="System Health"
      action={<Badge tone={overall === "operational" ? "success" : "warning"}>{HEALTH_LABEL[overall]}</Badge>}>
      <ul className="space-y-2.5">
        {services.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-sm">
            <span className={`h-2 w-2 rounded-full ${s.status === "operational" ? "bg-success" : "bg-warning"}`} />
            <span className="flex-1 text-ink">{s.name}</span>
            <span className="font-medium text-muted">{s.detail}</span>
          </li>
        ))}
      </ul>
      <button onClick={() => setView("system-health")} className="mt-3 text-sm font-semibold text-primary-strong hover:underline">
        View System Health →
      </button>
      <p className="mt-2 text-xs text-muted">Live probes at load time; no fabricated uptime history.</p>
    </Card>
  );
}
