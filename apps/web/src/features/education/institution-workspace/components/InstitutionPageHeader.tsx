"use client";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Btn, SampleBadge } from "../../shared/components/education-ui";
import { useInstitution } from "../hooks/useInstitution";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { useInstitutionStore } from "../store/institution-ui.store";
export function InstitutionPageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  const { institution } = useInstitution();
  const { academicYear, semester } = useAcademicFilters();
  const setView = useInstitutionStore((s) => s.setView);
  const openDialog = useInstitutionStore((s) => s.openDialog);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const mode = useInstitutionStore((s) => s.mode);
  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {children ?? (<>
            <Btn onClick={() => setView("reports")}>View Reports</Btn>
            <Btn onClick={() => openDialog("invite-members")}>Invite Members</Btn>
            <Btn variant="primary" onClick={() => openDrawer("create-cohort")}><Plus className="h-4 w-4" />Create Cohort</Btn>
          </>)}
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{institution.name} · {institution.type} · {institution.city}, {institution.country} · Academic Year {academicYear} · {semester}</span>
        {mode === "demo" ? <SampleBadge>Fictional sample institution</SampleBadge> : null}
      </p>
    </header>
  );
}
