"use client";
import { Card, Badge } from "../components/moderation-ui";
import { useModerationDecision } from "../hooks/useModerationDecision";
export function DecisionHistory() {
  const { decisions } = useModerationDecision();
  return (
    <Card title="Decision History">
      {decisions.length === 0 ? (
        <p className="text-sm text-muted">No decision recorded yet for this case.</p>
      ) : (
        <ul className="space-y-3">
          {decisions.map((d) => (
            <li key={d.id} className="rounded-xl border border-border p-3.5 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{d.action}</span>
                <Badge tone={d.approvalStatus === "Approved" || d.approvalStatus === "Not Required" ? "success" : d.approvalStatus === "Rejected" ? "error" : "warning"}>{d.approvalStatus}</Badge>
                {d.policyCodes.map((c) => <Badge key={c} tone="muted">{c}</Badge>)}
              </p>
              <p className="mt-1 text-muted">{d.recordedBy} · {d.recordedAt}{d.approver ? ` · Approver: ${d.approver}` : ""}</p>
              <p className="mt-1.5 text-ink"><span className="text-muted">Findings:</span> {d.findings}</p>
              <p className="mt-1 text-ink"><span className="text-muted">Rationale:</span> {d.rationale}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
