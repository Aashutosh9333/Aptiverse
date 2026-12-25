"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useCaseReports() {
  return useModerationStore((s) => s.reports);
}
