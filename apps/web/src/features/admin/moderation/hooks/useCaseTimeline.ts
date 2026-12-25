"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useCaseTimeline() {
  return useModerationStore((s) => s.timeline);
}
