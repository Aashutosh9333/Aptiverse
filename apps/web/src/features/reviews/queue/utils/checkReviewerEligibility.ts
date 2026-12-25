import type { ReviewRow } from "../types/reviewQueue.types";

export interface Eligibility {
  eligible: boolean;
  reason: string | null;
}

/** Client-side mirror of server eligibility (server remains authoritative):
 * available, under capacity, unassigned, not completed, never own work. */
export function checkReviewerEligibility(
  row: ReviewRow,
  workload: { available: boolean; myActive: number; capacity: number },
  currentUserId: string | null,
): Eligibility {
  if (currentUserId && row.contributorId === currentUserId)
    return { eligible: false, reason: "You cannot review your own submission." };
  if (row.status === "Completed")
    return { eligible: false, reason: "This review is already completed." };
  if (row.reviewer !== "Unassigned")
    return { eligible: false, reason: `Already assigned to ${row.reviewer}.` };
  if (!workload.available)
    return { eligible: false, reason: "You are marked unavailable for reviews." };
  if (workload.myActive >= workload.capacity)
    return { eligible: false, reason: "You are at your active review capacity." };
  return { eligible: true, reason: null };
}
