import { Badge } from "../components/moderation-ui";
import { AppealEvidence } from "./AppealEvidence";
import type { ModerationAppeal } from "../types/appeal.types";
export function AppealDetails({ appeal }: { appeal: ModerationAppeal }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{appeal.id}</span>
        <Badge tone={appeal.status === "Pending" ? "warning" : appeal.status === "Reversed" ? "success" : "pill"}>{appeal.status}</Badge>
      </p>
      <p className="text-muted">{appeal.appellant} · {appeal.submittedAt}</p>
      <p className="text-ink">{appeal.grounds}</p>
      <AppealEvidence evidence={appeal.evidence} />
      {appeal.decisionNote ? <p className="rounded-xl bg-surface-subtle p-3 text-ink">Outcome: {appeal.decisionNote} <span className="text-muted">({appeal.decidedBy})</span></p> : null}
    </div>
  );
}
