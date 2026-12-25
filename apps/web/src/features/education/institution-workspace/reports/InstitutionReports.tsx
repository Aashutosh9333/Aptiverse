"use client";
import { Download } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { ReportBuilder } from "./ReportBuilder";
import { ReportJobStatus } from "./ReportJobStatus";
export function InstitutionReports() {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Reports & Exports" subtitle="Institutional reports with aggregate data and export job history.">
        <Btn variant="primary" onClick={() => openDrawer("report-export")}><Download className="h-4 w-4" />Export Overview</Btn>
      </InstitutionPageHeader>
      <ReportBuilder />
      <Card><h2 className="mb-3 font-display text-lg font-bold text-ink">Report Jobs</h2><ReportJobStatus /></Card>
    </div>
  );
}
