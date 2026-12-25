"use client";
import { CaseStatusBadge } from "../components/CaseStatusBadge";
import { CasePriorityBadge } from "../components/CasePriorityBadge";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseProperties() {
  const caseData = useModerationStore((s) => s.caseData);
  const rows: [string, React.ReactNode][] = [
    ["Case ID", caseData.id], ["Category", caseData.category],
    ["Priority", <CasePriorityBadge key="p" priority={caseData.priority} />],
    ["Status", <CaseStatusBadge key="s" status={caseData.status} />],
    ["Assigned Team", caseData.assignedTeam], ["Assigned Moderator", caseData.assignedModerator],
  ];
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3">
          <dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
