"use client";
import { Badge, Card } from "../components/ops-ui";
import type { ServiceHealth } from "../types/systemHealth.types";
import { HEALTH_LABEL } from "../utils/calculateServiceStatus";

export function ServiceHealthCard({ service }: { service: ServiceHealth }) {
  return (
    <Card className="!p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-display font-bold text-ink">{service.name}</p>
        <Badge tone={service.status === "operational" ? "success" : service.status === "degraded" ? "warning" : "error"}>
          {HEALTH_LABEL[service.status]}
        </Badge>
      </div>
      <p className="mt-2 font-display text-xl font-bold text-ink">{service.detail}</p>
      <p className="text-xs text-muted">{service.detailLabel}</p>
      <div className="mt-3 space-y-1 border-t border-border pt-2 text-xs text-muted">
        <p className="flex justify-between"><span>Latency</span><span>{service.latencyMs === null ? "—" : `${service.latencyMs} ms`}</span></p>
        <p className="flex justify-between"><span>Error rate</span><span>{service.errorRate === null ? "—" : `${service.errorRate}%`}</span></p>
        <p className="flex justify-between"><span>Checked</span><span>{service.checkedAt}</span></p>
      </div>
    </Card>
  );
}
