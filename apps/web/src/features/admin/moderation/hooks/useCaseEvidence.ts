"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useCaseEvidence() {
  return useModerationStore((s) => s.evidence);
}
