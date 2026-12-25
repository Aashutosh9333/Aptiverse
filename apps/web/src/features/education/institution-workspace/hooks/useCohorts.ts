"use client";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useCohorts() {
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const orgId = useInstitutionStore((s) => s.orgId);
  return { cohorts, active: cohorts.filter((c) => c.status === "Active"), cohortHref: (id: string) => `/institutions/${orgId}/cohorts/${id}` };
}
