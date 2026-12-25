import { Badge } from "../components/moderation-ui";
import type { ModerationAction } from "../types/moderationDecision.types";
export function DecisionReview({ findings, action, rationale, policyCodes }: {
  findings: string; action: ModerationAction; rationale: string; policyCodes: string[];
}) {
  return (
    <div className="space-y-3 text-sm">
      <p><span className="text-muted">Action:</span> <span className="font-semibold text-ink">{action}</span></p>
      <p><span className="text-muted">Policies:</span> {policyCodes.map((c) => <Badge key={c} tone="muted">{c}</Badge>)}</p>
      <div><p className="text-muted">Findings</p><p className="mt-0.5 text-ink">{findings}</p></div>
      <div><p className="text-muted">Rationale</p><p className="mt-0.5 text-ink">{rationale}</p></div>
    </div>
  );
}
