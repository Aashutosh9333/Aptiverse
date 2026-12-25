"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useModerationCase() {
  const caseData = useModerationStore((s) => s.caseData); return caseData;
}
