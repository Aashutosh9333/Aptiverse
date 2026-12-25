"use client";
import { ReportSummary } from "./ReportSummary";
import { ReportedResourceCard } from "./ReportedResourceCard";
import { AssociatedReports } from "../reports/AssociatedReports";
import { EvidenceTable } from "../evidence/EvidenceTable";
import { CaseTimeline } from "../timeline/CaseTimeline";
import { InternalNotes } from "../notes/InternalNotes";
export function CaseOverview() {
  return (
    <div className="space-y-4">
      <ReportSummary />
      <ReportedResourceCard />
      <AssociatedReports compact />
      <EvidenceTable compact />
      <div className="grid gap-4 lg:grid-cols-2">
        <CaseTimeline compact />
        <InternalNotes compact />
      </div>
    </div>
  );
}
