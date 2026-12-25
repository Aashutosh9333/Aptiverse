import { Badge } from "../components/moderation-ui";
import { HIGH_IMPACT_ACTIONS, type ModerationAction } from "../types/moderationDecision.types";
export function ActionImpactPreview({ action }: { action: ModerationAction }) {
  const high = HIGH_IMPACT_ACTIONS.includes(action);
  return (
    <div className="rounded-xl bg-surface-subtle p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-ink">Impact preview {high ? <Badge tone="error">High impact — independent approval required</Badge> : <Badge tone="success">Standard action</Badge>}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
        <li>Target: the subject of this case. Findings, decision and execution are recorded separately.</li>
        <li>{high ? "Enforcement applies only after a second authorized approver confirms." : "Applies when the decision is recorded; reversible through appeal or decision reversal."}</li>
        <li>The subject is notified with the reason and appeal route; reporter identity and internal notes stay private.</li>
        <li>The decision, findings and policy versions are written to the append-only audit history.</li>
      </ul>
    </div>
  );
}
