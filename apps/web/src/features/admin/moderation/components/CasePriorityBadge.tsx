import { Badge } from "./moderation-ui";
import type { CasePriority } from "../types/moderationCase.types";
export function CasePriorityBadge({ priority }: { priority: CasePriority }) {
  return <Badge tone={priority === "High" ? "error" : priority === "Medium" ? "warning" : "muted"}>{priority} Priority</Badge>;
}
