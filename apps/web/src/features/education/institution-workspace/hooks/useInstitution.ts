"use client";
import { EMPTY_KPIS } from "../../shared/services/institutions.adapters";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useInstitution() {
  const orgId = useInstitutionStore((s) => s.orgId);
  const institution = useInstitutionStore((s) => s.institution);
  const kpis = useInstitutionStore((s) => s.kpis);
  const mode = useInstitutionStore((s) => s.mode);
  return {
    institution: institution ?? { id: orgId, name: "Institution", shortName: "—", type: "Institution", city: "—", country: "—", academicYear: "—" },
    kpis: kpis ?? EMPTY_KPIS,
    mode,
  };
}
