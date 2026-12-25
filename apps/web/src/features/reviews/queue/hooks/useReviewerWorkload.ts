"use client";
import { useMemo } from "react";
import type { ReviewerWorkload } from "../types/reviewQueue.types";

/** Derives workload display state: remaining capacity, slot bars, claim gate. */
export function useReviewerWorkload(myActive: number, capacity: number, available: boolean): ReviewerWorkload {
  return useMemo(() => {
    const remaining = Math.max(0, capacity - myActive);
    return {
      myActive,
      capacity,
      available,
      remaining,
      slots: Array.from({ length: capacity }, (_, i) => i < myActive),
      canClaim: available && myActive < capacity,
    };
  }, [myActive, capacity, available]);
}
