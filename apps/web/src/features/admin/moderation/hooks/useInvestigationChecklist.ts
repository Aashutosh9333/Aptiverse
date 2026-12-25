"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useInvestigationChecklist() {
  const checklist = useModerationStore((s) => s.checklist); const toggle = useModerationStore((s) => s.toggleChecklist); return { checklist, toggle, done: checklist.filter((c) => c.done).length, total: checklist.length };
}
