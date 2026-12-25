import { Badge } from "../components/moderation-ui";
import type { EnforcementAction } from "../types/moderationDecision.types";
export function EnforcementStatus({ enforcement }: { enforcement: EnforcementAction }) {
  return <Badge tone={enforcement.status === "Active" ? "error" : enforcement.status === "Reversed" ? "success" : "muted"}>{enforcement.status}</Badge>;
}
