import type { HealthStatus, ServiceHealth } from "../types/systemHealth.types";

export function calculateServiceStatus(services: ServiceHealth[]): HealthStatus {
  if (services.some((s) => s.status === "outage")) return "outage";
  if (services.some((s) => s.status === "degraded")) return "degraded";
  if (services.some((s) => s.status === "maintenance")) return "maintenance";
  return "operational";
}
export const HEALTH_LABEL: Record<HealthStatus, string> = {
  operational: "Operational", degraded: "Degraded", outage: "Outage", maintenance: "Maintenance",
};
