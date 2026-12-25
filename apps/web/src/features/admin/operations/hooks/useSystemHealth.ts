"use client";
import { useOperationsStore } from "../store/operations-ui.store";
import { calculateServiceStatus } from "../utils/calculateServiceStatus";

export function useSystemHealth() {
  const services = useOperationsStore((s) => s.services);
  const incidents = useOperationsStore((s) => s.incidents);
  return {
    services, incidents,
    overall: calculateServiceStatus(services),
    openIncidents: incidents.filter((i) => i.status !== "resolved"),
  };
}
