"use client";
import { DrawerShell } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
import { CohortCreationWizard } from "./CohortCreationWizard";
export function CreateCohortDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  return (
    <DrawerShell title="Create Cohort" onClose={closeDrawer}>
      <p className="mb-4 text-sm text-muted">Organized academic group with curriculum, projects and assessments.</p>
      <CohortCreationWizard onDone={closeDrawer} />
    </DrawerShell>
  );
}
