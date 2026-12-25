"use client";
import { Card, Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function ReportSummary() {
  const caseData = useModerationStore((s) => s.caseData);
  return (
    <Card title="Report Summary" action={<span className="text-xs text-muted">Case Overview</span>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><p className="text-xs text-muted">Reported Issue</p><p className="mt-0.5 text-sm font-semibold text-ink">{caseData.issue}</p></div>
        <div><p className="text-xs text-muted">Report Category</p><p className="mt-0.5 text-sm font-semibold text-ink">{caseData.category}</p></div>
      </div>
      <p className="mt-4 text-xs text-muted">Description</p>
      <p className="mt-0.5 text-sm text-ink">
        Multiple candidates reported discrepancies between the published job listing compensation/terms and
        follow-up recruitment communications, including an alleged request for an upfront processing or assessment fee.
      </p>
      <p className="mt-4 text-xs text-muted">Report Reasons</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <Badge tone="muted">Potentially misleading job information</Badge>
        <Badge tone="muted">Alleged recruitment fee request</Badge>
        <Badge tone="muted">Inconsistent compensation details</Badge>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><p className="text-xs text-muted">Source</p><p className="mt-0.5 text-sm text-ink">User-submitted reports</p></div>
        <div><p className="text-xs text-muted">Current Finding</p><p className="mt-0.5 text-sm text-ink">{caseData.finding}</p></div>
      </div>
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
        Reports are allegations and must be evaluated against available evidence. No finding is made until a decision is recorded.
      </p>
    </Card>
  );
}
