import type { TimelineEvent } from "../types/moderationCase.types";
export function formatCaseTimeline(events: TimelineEvent[], kind: string): TimelineEvent[] {
  const sorted = [...events];
  return kind === "All" ? sorted : sorted.filter((e) => e.kind === kind);
}
export const TIMELINE_KINDS = ["All", "report", "note", "decision", "enforcement", "appeal", "assignment", "system"] as const;
