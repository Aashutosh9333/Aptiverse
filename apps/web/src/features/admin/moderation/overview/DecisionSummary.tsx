"use client";
import { Card, Btn, Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function DecisionSummary() {
  const decisions = useModerationStore((s) => s.decisions);
  const openDialog = useModerationStore((s) => s.openDialog);
  const saveDraft = useModerationStore((s) => s.saveDraft);
  const latest = decisions[0];
  return (
    <Card title="Moderation Decision" action={<Badge tone={latest ? "pill" : "muted"}>{latest ? latest.action : "Not Recorded"}</Badge>}>
      {latest ? (
        <p className="text-sm text-muted">
          Recorded by {latest.recordedBy} · {latest.recordedAt} · Approval: {latest.approvalStatus}
        </p>
      ) : (
        <p className="text-sm text-muted">No decision recorded yet. Complete the investigation checklist, then record a human decision with documented findings.</p>
      )}
      <Btn variant="primary" className="mt-3 w-full" onClick={() => openDialog("decision")}>Record Decision</Btn>
      <Btn className="mt-2 w-full" onClick={saveDraft}>Save Investigation Draft</Btn>
    </Card>
  );
}
