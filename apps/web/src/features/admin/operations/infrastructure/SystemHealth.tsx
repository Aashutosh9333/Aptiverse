"use client";
import { Badge, SampleNote } from "../components/ops-ui";
import { useSystemHealth } from "../hooks/useSystemHealth";
import { HEALTH_LABEL } from "../utils/calculateServiceStatus";
import { APIPerformanceChart } from "./APIPerformanceChart";
import { DatabaseHealth } from "./DatabaseHealth";
import { ServiceHealthCard } from "./ServiceHealthCard";
import { WorkerHealth } from "./WorkerHealth";

/** State P30-L: system health monitoring dashboard. */
export function SystemHealth() {
  const { services, overall, openIncidents } = useSystemHealth();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">System Health</h2>
          <p className="mt-1 text-sm text-muted">Live service probes. Historical performance is not collected yet.</p>
        </div>
        <Badge tone={overall === "operational" ? "success" : "warning"}>{HEALTH_LABEL[overall]}</Badge>
        {openIncidents.length > 0 ? <Badge tone="warning">{openIncidents.length} open incident</Badge> : null}
      </div>
      <SampleNote>Probes run at load time against the real API/database. No uptime history is fabricated.</SampleNote>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {services.map((s) => <ServiceHealthCard key={s.id} service={s} />)}
      </div>
      <APIPerformanceChart />
      <div className="grid gap-4 xl:grid-cols-2">
        <DatabaseHealth />
        <WorkerHealth />
      </div>
    </div>
  );
}
