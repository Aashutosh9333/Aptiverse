import { Badge } from "./moderation-ui";
import type { CaseStatus } from "../types/moderationCase.types";
export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const tone = status === "Resolved" ? "success" : status === "Escalated" || status === "Pending Approval" ? "warning" : status === "Merged" ? "muted" : "pill";
  return <Badge tone={tone}>{status}</Badge>;
}
