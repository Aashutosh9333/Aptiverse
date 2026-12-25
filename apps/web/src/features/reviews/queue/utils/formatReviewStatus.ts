import type { ReviewStatus } from "../types/reviewQueue.types";

/** Display label for a review status (accepts API-style slugs too). */
export function formatReviewStatus(status: ReviewStatus | string): string {
  if (status.includes("-")) {
    return status.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }
  return status;
}

/** Badge classes per status, using the DEVNOTES palette tokens. */
export function reviewStatusClassName(status: ReviewStatus): string {
  switch (status) {
    case "Resubmitted":
      return "bg-pill text-accent-purple";
    case "Completed":
      return "bg-success-soft text-success-strong";
    default:
      return "bg-pill text-primary-strong";
  }
}
