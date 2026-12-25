"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useModerationDecision() {
  const decisions = useModerationStore((s) => s.decisions); const recordDecision = useModerationStore((s) => s.recordDecision); return { decisions, latest: decisions[0] ?? null, recordDecision };
}
