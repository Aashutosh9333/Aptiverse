"use client";
import { Card } from "../components/moderation-ui";
import { ReportCard } from "./ReportCard";
import { DuplicateReportManager } from "./DuplicateReportManager";
import { useCaseReports } from "../hooks/useCaseReports";
export function AssociatedReports({ compact }: { compact?: boolean }) {
  const reports = useCaseReports();
  return (
    <Card title="Associated Reports" action={<span className="text-xs text-muted">{reports.length} reports linked to this case</span>}>
      <div className="space-y-3">
        {reports.map((r) => <ReportCard key={r.id} report={r} />)}
      </div>
      {!compact ? <DuplicateReportManager /> : null}
    </Card>
  );
}
