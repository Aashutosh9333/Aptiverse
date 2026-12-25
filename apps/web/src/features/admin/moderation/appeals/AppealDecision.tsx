import { Badge } from "../components/moderation-ui";
import type { ModerationAppeal } from "../types/appeal.types";
export function AppealDecision({ appeal }: { appeal: ModerationAppeal }) {
  if (appeal.status === "Pending") return <Badge tone="warning">Appeal pending review</Badge>;
  return <Badge tone={appeal.status === "Reversed" ? "success" : "pill"}>Decision {appeal.status.toLowerCase()} on appeal</Badge>;
}
