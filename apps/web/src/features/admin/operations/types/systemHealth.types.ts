export type HealthStatus = "operational" | "degraded" | "outage" | "maintenance";

export interface ServiceHealth {
  id: string;
  name: string;
  status: HealthStatus;
  detail: string;      // e.g. "99.98%" uptime or "P95: 142 ms"
  detailLabel: string; // e.g. "Uptime (30d)"
  latencyMs: number | null;
  errorRate: number | null; // percent
  checkedAt: string;
}

export interface IncidentUpdate { at: string; author: string; note: string; }
export interface Incident {
  id: string;
  title: string;
  severity: "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
  status: "investigating" | "identified" | "monitoring" | "resolved";
  service: string;
  startedAt: string;
  owner: string;
  updates: IncidentUpdate[];
}
