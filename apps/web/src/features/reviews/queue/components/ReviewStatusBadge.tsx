"use client";
import type { ReviewStatus } from "../types/reviewQueue.types";
import { formatReviewStatus, reviewStatusClassName } from "../utils/formatReviewStatus";

export function ReviewStatusBadge({ status, withClock = false }: { status: ReviewStatus; withClock?: boolean }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${reviewStatusClassName(status)}`}>
      {withClock ? "◷ " : ""}{formatReviewStatus(status)}
    </span>
  );
}
