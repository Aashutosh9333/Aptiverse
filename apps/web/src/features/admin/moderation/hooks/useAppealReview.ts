"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useAppealReview() {
  const appeals = useModerationStore((s) => s.appeals); const decideAppeal = useModerationStore((s) => s.decideAppeal); return { appeals, decideAppeal };
}
